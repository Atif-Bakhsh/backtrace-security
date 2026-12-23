import { Timeline } from '@/components/timeline/Timeline';
import { ErrorNotice } from '@/components/ui/Notice';
import { getCopy, useCopy } from '@/i18n/copy';
import { searchIncidents } from '@/lib/api/client';
import type { Exposure } from '@/lib/api/types';
import { formatNumber } from '@/lib/format';
import { getVerdictMessage, isComplete } from '@/lib/incident';
import type { IncidentQuery } from '@/lib/query';
import { buildReport } from '@/lib/report';
import { CopyReport } from './CopyReport';
import { CoverageSummary } from './CoverageSummary';
import { ExposureDetail } from './ExposureDetail';
import { NoMatchSteps } from './NoMatchSteps';
import styles from './SearchResults.module.css';
import { VersionLinks } from './VersionLinks';

const OPEN_DETAILS = 8;

function ExposureList({ exposures }: { exposures: Exposure[] }) {
  return exposures.map((exposure) => <ExposureDetail key={exposure.id} exposure={exposure} />);
}

type MatchesProps = { matches: Exposure[]; now: number; initialTime?: number };

function Matches({ matches, now, initialTime }: MatchesProps) {
  const { t } = useCopy();
  const hidden = matches.slice(OPEN_DETAILS);

  return (
    <>
      <section className={styles.timeline} aria-label={t('search.matches.timeline')}>
        <Timeline exposures={matches} now={now} initialTime={initialTime} />
      </section>
      <section className={styles.details}>
        <h2 className={styles.heading}>{t('search.matches.heading')}</h2>
        <p className="muted">{t('search.caveat.match')}</p>
        <div className={styles.list}>
          <ExposureList exposures={matches.slice(0, OPEN_DETAILS)} />
          {hidden.length > 0 && (
            <details>
              <summary className={styles.more}>
                {t('search.matches.more', {
                  count: hidden.length,
                  n: formatNumber(hidden.length),
                })}
              </summary>
              <ExposureList exposures={hidden} />
            </details>
          )}
        </div>
      </section>
    </>
  );
}

export async function SearchResults({ query }: { query: IncidentQuery }) {
  const [copy, result] = await Promise.all([
    getCopy(),
    searchIncidents(query.packageName, query.version),
  ]);
  if (!result.ok) return <ErrorNotice error={result.error} />;

  const { t } = copy;
  const { verdict, coverage, matches } = result.data;
  const { key, values } = getVerdictMessage(result.data, copy);
  // Something that has left is best shown at the moment it arrived.
  const initialTime =
    verdict === 'previously_exposed' && matches[0]
      ? Date.parse(matches[0].introduced.committedAt)
      : undefined;
  const isEveryVersion = result.data.query.versionRange === null;

  return (
    <>
      <h2
        className={styles.verdict}
        data-verdict={verdict === 'no_match' && !isComplete(coverage) ? 'incomplete' : verdict}
      >
        {t.rich(key, {
          ...values,
          answer: (chunks) => <span className={styles.answer}>{chunks}</span>,
        })}
      </h2>
      <CoverageSummary coverage={coverage} />
      {isEveryVersion && matches.length > 0 && (
        <VersionLinks packageName={result.data.query.packageName} exposures={matches} />
      )}
      {coverage.repositoriesSearched > 0 && (
        <CopyReport report={buildReport(result.data, result.receivedAt, copy)} />
      )}

      {matches.length > 0 ? (
        <Matches matches={matches} now={result.receivedAt} initialTime={initialTime} />
      ) : (
        <>
          <p className={styles.caveat}>{t('search.caveat.noMatch')}</p>
          <NoMatchSteps {...result.data} />
        </>
      )}
    </>
  );
}

export function SearchResultsLoading() {
  const { t } = useCopy();
  return (
    <p className="muted" role="status">
      {t('search.loading')}
    </p>
  );
}
