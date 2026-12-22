import type { Metadata } from 'next';
import { FindingsFilters } from '@/components/alerts/FindingsFilters';
import { FindingsOverview } from '@/components/alerts/FindingsOverview';
import { FindingsTable } from '@/components/alerts/FindingsTable';
import { ScanButton } from '@/components/alerts/ScanButton';
import { ErrorNotice, Notice } from '@/components/ui/Notice';
import { Pagination } from '@/components/ui/Pagination';
import { getFindingsSummary, listFindings, listRepositories } from '@/lib/api/client';
import { buildAlertsHref, parseFindingsQuery } from '@/lib/findings';
import styles from './page.module.css';

export const metadata: Metadata = { title: 'Alerts' };

export default async function AlertsPage({ searchParams }: PageProps<'/alerts'>) {
  const query = parseFindingsQuery(await searchParams);
  const [summary, findings, repositories] = await Promise.all([
    getFindingsSummary(),
    listFindings(query),
    listRepositories(),
  ]);
  const neverScanned = summary.ok && summary.data.lastScannedAt === null;

  return (
    <div className="container page">
      <div className={styles.header}>
        <div>
          <h1 className="pageTitle">Alerts</h1>
          <p className="pageIntro">
            Once a day, Backtrace checks the versions in each current lockfile against the OSV
            advisory database.
          </p>
        </div>
        {summary.ok && <ScanButton lastScannedAt={summary.data.lastScannedAt} />}
      </div>

      {summary.ok && <FindingsOverview summary={summary.data} />}

      {findings.ok ? (
        <>
          <FindingsFilters
            query={query}
            repositories={repositories.ok ? repositories.data.items : []}
          />
          {findings.data.items.length > 0 ? (
            <FindingsTable findings={findings.data.items} query={query} />
          ) : (
            <Notice
              title={neverScanned ? 'Nothing scanned yet' : 'No findings match these filters'}
            >
              <p>
                {neverScanned
                  ? 'Run a scan to check the versions in each lockfile now.'
                  : 'This reflects advisories known at the last scan. It is not proof of safety.'}
              </p>
            </Notice>
          )}
          <Pagination
            meta={findings.data.meta}
            getHref={(page) => buildAlertsHref(query, { page })}
          />
        </>
      ) : (
        <div className={styles.error}>
          <ErrorNotice error={findings.error} />
        </div>
      )}
    </div>
  );
}
