import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHero from '@/components/PageHero';
import Prose from '@/components/Prose';
import FixtureRow from '@/components/FixtureRow';
import StandingsTable from '@/components/StandingsTable';
import { getCompetitions, getCompetition, getStandings, getFixtures } from '@/lib/airtable';
import { isPlayed } from '@/lib/format';

export const revalidate = 600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getCompetitions()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const c = await getCompetition(params.slug);
  return c ? { title: c.name, description: c.summary || `${c.name}: table, results, teams and gallery.` } : { title: 'Competition not found' };
}

export default async function CompetitionPage({ params }) {
  const c = await getCompetition(params.slug);
  if (!c) notFound();
  const [table, fixtures] = await Promise.all([getStandings(c.slug), getFixtures({ team: c.slug })]);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = fixtures.filter((f) => !isPlayed(f) && f.date >= today).sort((a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : 0));
  const results = fixtures.filter(isPlayed).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  // Group results by round when a competition has several (e.g. pools, then knockouts).
  // Knockout rounds come first, newest first; pool/group rounds follow in name order.
  const isPoolRound = (r) => /^(pool|group)\b/i.test(r || '');
  const lastIndex = (r) => fixtures.reduce((m, f, i) => (f.round === r ? i : m), -1);
  const roundNames = [...new Set(results.map((f) => f.round || ''))];
  const resultGroups = roundNames
    .sort((a, b) => {
      if (isPoolRound(a) !== isPoolRound(b)) return isPoolRound(a) ? 1 : -1;
      if (isPoolRound(a)) return a.localeCompare(b);
      return lastIndex(b) - lastIndex(a);
    })
    .map((r) => ({ round: r, list: results.filter((f) => (f.round || '') === r) }));
  const groupedResults = resultGroups.length > 1;
  const groups = c.groups || [];
  const facts = c.facts || [];
  const teams = c.teams.length
    ? c.teams
    : groups.length
      ? groups.flatMap((g) => g.teams)
      : [...new Set(table.map((r) => r.team))].sort();
  // One table per stage (e.g. "Pool A", "Pool B"), in the order they first appear
  const stages = [...new Set(table.map((r) => r.stage || ''))];
  const tables = stages.map((st) => ({ stage: st, rows: table.filter((r) => (r.stage || '') === st) }));
  const multi = tables.length > 1;

  return (
    <>
      <PageHero title={c.name} intro={[c.category, c.season].filter(Boolean).join(', ')} image={c.image || undefined} />

      <section className="section">
        <div className="wrap comp-intro">
          {c.logo ? <img className="comp-logo" src={c.logo} alt={`${c.name} logo`} /> : null}
          <div>
            {c.description ? <Prose text={c.description} /> : <p className="lede">{c.summary}</p>}
            {facts.length ? (
              <dl className="facts">
                {facts.map((f) => (
                  <div key={f.label + f.value}><dt>{f.label}</dt><dd>{f.value}</dd></div>
                ))}
              </dl>
            ) : null}
          </div>
        </div>
      </section>

      <section className="section section--mist" aria-labelledby="table">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="table" className="h2">{multi || (!table.length && groups.length) ? 'Pools' : 'League table'}</h2>
              {!multi && (tables[0]?.stage || c.season) ? <p className="muted">{[c.season, tables[0]?.stage].filter(Boolean).join(', ')}</p> : null}
            </div>
          </div>
          {table.length ? (
            multi ? (
              <div className="stage-tables">
                {tables.map((t) => (
                  <div key={t.stage}>
                    <h3 className="squad-h">{t.stage || 'Table'}</h3>
                    <StandingsTable rows={t.rows} />
                  </div>
                ))}
              </div>
            ) : (
              <StandingsTable rows={table} />
            )
          ) : groups.length ? (
            <>
              <ul className="pool-grid">
                {groups.map((g) => (
                  <li key={g.name} className="pool-card">
                    <h3>{g.name}</h3>
                    <ul>{g.teams.map((t) => <li key={t}>{t}</li>)}</ul>
                  </li>
                ))}
              </ul>
              <p className="muted" style={{ marginTop: 20 }}>Pool tables will appear here as results come in.</p>
            </>
          ) : (
            <p className="empty">The table will appear here once the season is under way.</p>
          )}
          {table.length && c.tableNote ? <p className="muted" style={{ marginTop: 20 }}>{c.tableNote}</p> : null}
        </div>
      </section>

      <section className="section" aria-labelledby="results">
        <div className="wrap">
          {upcoming.length ? (
            <div className="fixture-group">
              <h2>Upcoming</h2>
              <ul className="fixtures">{upcoming.map((f) => <FixtureRow key={f.id} f={f} />)}</ul>
            </div>
          ) : null}
          <div className="fixture-group">
            <h2 id="results">Results</h2>
            {!results.length ? (
              <p className="empty">Results will appear here after each round.</p>
            ) : groupedResults ? (
              resultGroups.map((g) => (
                <div key={g.round} className="result-round">
                  <h3 className="squad-h">{g.round || 'Other matches'}</h3>
                  <ul className="fixtures">{g.list.map((f) => <FixtureRow key={f.id} f={f} />)}</ul>
                </div>
              ))
            ) : (
              <ul className="fixtures">{results.map((f) => <FixtureRow key={f.id} f={f} />)}</ul>
            )}
          </div>
        </div>
      </section>

      <section className="section section--navy" aria-labelledby="teams">
        <div className="wrap two-col">
          <div>
            <h2 id="teams" className="h2">Teams</h2>
            {teams.length ? <p style={{ marginTop: 16, color: 'rgba(255,255,255,.8)' }}>{teams.length} teams</p> : null}
          </div>
          {teams.length ? (
            <ul className="team-list">{teams.map((t) => <li key={t}>{t}</li>)}</ul>
          ) : (
            <p className="lede">The list of teams will be published before the competition starts.</p>
          )}
        </div>
      </section>

      <section className="section" aria-labelledby="gallery">
        <div className="wrap">
          <h2 id="gallery" className="h2" style={{ marginBottom: 28 }}>Gallery</h2>
          {c.gallery.length ? (
            <ul className="gallery">
              {c.gallery.map((src, i) => (
                <li key={src + i}>
                  <a href={src} target="_blank" rel="noopener noreferrer"><img src={src} alt={`${c.name} photo ${i + 1}`} loading="lazy" /></a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">Photos from this competition are coming soon. Got some to share? <Link className="text-link" href="/contact?topic=Media%20%26%20Press">Send them to us</Link>.</p>
          )}
        </div>
      </section>

      <section className="section section--mist">
        <div className="wrap btn-row">
          <Link href="/competitions" className="btn btn-navy">All competitions</Link>
        </div>
      </section>
    </>
  );
}
