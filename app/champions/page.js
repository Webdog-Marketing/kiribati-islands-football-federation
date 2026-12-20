import Link from 'next/link';
import PageHero from '@/components/PageHero';
import { getChampions, honours, associations, records } from '@/lib/airtable';
import { teams } from '@/lib/teams';

export const revalidate = 600;
export const metadata = {
  title: 'Champions & records',
  description: 'Kiribati national team honours and records, and champions from KIFF and island association competitions.',
};

const teamName = (slug) => teams.find((t) => t.slug === slug)?.nickname || teams.find((t) => t.slug === slug)?.name || '';

export default async function Champions() {
  const champions = await getChampions();
  // Group champions by competition, newest season first
  const byComp = [...new Set(champions.map((c) => c.competition))].map((comp) => ({
    comp,
    association: champions.find((c) => c.competition === comp)?.association || '',
    rows: champions.filter((c) => c.competition === comp).sort((a, b) => (a.season < b.season ? 1 : -1)),
  }));
  const kiff = byComp.filter((g) => !g.association);
  const assocChamps = (slug) => byComp.filter((g) => g.association === slug);
  const sortedHonours = [...honours].sort((a, b) => (a.year < b.year ? 1 : -1));

  return (
    <>
      <PageHero
        title="Champions & records"
        intro="Honours and records from Kiribati’s national teams, and the champions of competitions across our islands."
        image="/images/idc-2026-trophy.jpg"
        imageAlt=""
        position="50% 35%"
      />

      <section className="section section--navy" aria-labelledby="honours">
        <div className="wrap two-col">
          <div>
            <h2 id="honours" className="h2">National team honours</h2>
          </div>
          <ul className="honours">
            {sortedHonours.map((h) => (
              <li key={h.year + h.title}>
                <span className="year">{h.year}</span>
                <div>
                  <h3>{h.title}</h3>
                  <p>{[teamName(h.team), h.detail].filter(Boolean).join('. ')}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="records">
        <div className="wrap">
          <h2 id="records" className="h2" style={{ marginBottom: 32 }}>Records</h2>
          <ul className="record-grid">
            {records.map((r) => (
              <li key={r.label} className="record">
                <p className="record-label">{r.team} · {r.label}</p>
                <p className="record-value">{r.value}</p>
                {r.detail ? <p className="record-detail">{r.detail}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--mist" aria-labelledby="kiff-champions">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="kiff-champions" className="h2">KIFF competitions</h2>
              <p className="muted">Champions of the national competitions run by KIFF.</p>
            </div>
            <Link href="/competitions" className="text-link">All competitions</Link>
          </div>
          {kiff.length ? (
            <div className="champ-groups">
              {kiff.map((g) => <ChampTable key={g.comp} group={g} />)}
            </div>
          ) : (
            <p className="empty">The 2026 KIFF Pro League and Business Runga are still being played. Their champions will be added here.</p>
          )}
        </div>
      </section>

      <section className="section" aria-labelledby="associations">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2 id="associations" className="h2">Island associations</h2>
              <p className="muted">Football is organised island by island, and each association runs its own competitions under KIFF. Get to know the islands and the clubs that play there.</p>
            </div>
          </div>
          <div className="assoc-list">
            {[...associations].sort((x, y) => x.name.localeCompare(y.name)).map((a) => (
              <article key={a.slug} id={a.slug} className="assoc">
                <div className="assoc-head">
                  <h3>{a.name}</h3>
                  <p className="tag">{a.island}</p>
                  {a.image ? <img className="assoc-photo" src={a.image} alt={a.imageAlt || ''} loading="lazy" /> : null}
                  {a.about ? <p>{a.about}</p> : null}
                  {a.competitions?.length ? (
                    <p className="assoc-comps"><strong>Competitions:</strong> {a.competitions.join(', ')}</p>
                  ) : null}
                  {a.facebook ? (
                    <p className="assoc-comps"><a className="text-link" href={a.facebook} target="_blank" rel="noopener noreferrer">Follow {a.name.replace(' Football Association', ' FA')} on Facebook</a></p>
                  ) : null}
                  {a.facts?.length ? (
                    <dl className="facts assoc-facts">
                      {a.facts.map((f) => (
                        <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
                      ))}
                    </dl>
                  ) : null}
                </div>
                <div>
                  {assocChamps(a.slug).length ? (
                    assocChamps(a.slug).map((g) => <ChampTable key={g.comp} group={g} />)
                  ) : (
                    <p className="empty">Champions coming soon.</p>
                  )}
                </div>
              </article>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 32 }}>
            Are you part of an island association? <Link className="text-link" href="/contact?topic=General%20Enquiry">Send us your champions</Link> and we&rsquo;ll add them.
          </p>
        </div>
      </section>
    </>
  );
}

function ChampTable({ group }) {
  const showRunnerUp = group.rows.some((r) => r.runnerUp);
  const showScore = group.rows.some((r) => r.score);
  const showNote = group.rows.some((r) => r.note);
  return (
    <div className="champ-table">
      <h4 className="squad-h">{group.comp}</h4>
      <div className="table-scroll">
        <table className="standings champs">
          <thead>
            <tr>
              <th scope="col">Season</th>
              <th scope="col" className="c-team">Champion</th>
              {showRunnerUp ? <th scope="col" className="c-team">Runner-up</th> : null}
              {showScore ? <th scope="col">Final</th> : null}
              {showNote ? <th scope="col" className="c-team c-hide">Notes</th> : null}
            </tr>
          </thead>
          <tbody>
            {group.rows.map((r) => (
              <tr key={r.season + r.champion}>
                <td>{r.season}</td>
                <th scope="row" className="c-team">{r.champion}</th>
                {showRunnerUp ? <td className="c-team">{r.runnerUp}</td> : null}
                {showScore ? <td>{r.score}</td> : null}
                {showNote ? <td className="c-team c-hide">{r.note}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
