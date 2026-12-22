import { Timeline } from '@/components/timeline/Timeline';
import { ErrorNotice } from '@/components/ui/Notice';
import { searchIncidents } from '@/lib/api/client';
import type { Exposure } from '@/lib/api/types';
import { getVerdictText } from '@/lib/incident';
import type { IncidentQuery } from '@/lib/query';
import { CoverageSummary } from './CoverageSummary';
import { ExposureDetail } from './ExposureDetail';
import styles from './SearchResults.module.css';

const OPEN_DETAILS = 8;

function ExposureList({ exposures }: { exposures: Exposure[] }) {
  return exposures.map((exposure) => <ExposureDetail key={exposure.id} exposure={exposure} />);
}

export async function SearchResults({ query }: { query: IncidentQuery }) {
  const result = await searchIncidents(query.packageName, query.version);
  if (!result.ok) return <ErrorNotice error={result.error} />;

  const { verdict, coverage, matches } = result.data;
  const { answer, rest } = getVerdictText(result.data);
  // Something that has left is best shown at the moment it arrived.
  const initialTime =
    verdict === 'previously_exposed' && matches[0]
      ? Date.parse(matches[0].introduced.committedAt)
      : undefined;
  const hidden = matches.slice(OPEN_DETAILS);

  return (
    <>
      <h2 className={styles.verdict} data-verdict={verdict}>
        <span className={styles.answer}>{answer}</span> {rest}
      </h2>
      <CoverageSummary coverage={coverage} />

      {verdict === 'no_match' ? (
        <p className={styles.caveat}>
          No match is not proof of safety. It covers only the lockfile history that was searched, on
          the default branch, and nothing installed outside it.
        </p>
      ) : (
        <>
          <section className={styles.timeline} aria-label="Timeline">
            <Timeline exposures={matches} now={result.receivedAt} initialTime={initialTime} />
          </section>
          <section className={styles.details}>
            <h2 className={styles.heading}>What happened in each repository</h2>
            <p className="muted">
              A lockfile shows that a version was specified. It does not show that it was installed
              or that it ran.
            </p>
            <div className={styles.list}>
              <ExposureList exposures={matches.slice(0, OPEN_DETAILS)} />
              {hidden.length > 0 && (
                <details>
                  <summary className={styles.more}>Show {hidden.length} more</summary>
                  <ExposureList exposures={hidden} />
                </details>
              )}
            </div>
          </section>
        </>
      )}
    </>
  );
}

export function SearchResultsLoading() {
  return (
    <p className="muted" role="status">
      Searching lockfile history
    </p>
  );
}
