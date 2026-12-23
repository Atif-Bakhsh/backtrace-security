import type { Metadata } from 'next';
import { FindingsFilters } from '@/components/alerts/FindingsFilters';
import { FindingsOverview } from '@/components/alerts/FindingsOverview';
import { FindingsTable } from '@/components/alerts/FindingsTable';
import { ScanButton } from '@/components/alerts/ScanButton';
import { ErrorNotice, Notice } from '@/components/ui/Notice';
import { Pagination } from '@/components/ui/Pagination';
import { getCopy } from '@/i18n/copy';
import { redirect } from '@/i18n/navigation';
import { getFindingsSummary, listFindings, listRepositories } from '@/lib/api/client';
import { buildAlertsHref, parseFindingsQuery } from '@/lib/findings';
import { isPastEnd } from '@/lib/query';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getCopy();
  return { title: t('alerts.title') };
}

export default async function AlertsPage({ searchParams }: PageProps<'/[locale]/alerts'>) {
  const query = parseFindingsQuery(await searchParams);
  const [{ t, locale }, summary, findings, repositories] = await Promise.all([
    getCopy(),
    getFindingsSummary(),
    listFindings(query),
    listRepositories(),
  ]);
  if (findings.ok && isPastEnd(findings.data.meta)) {
    redirect({ href: buildAlertsHref(query, { page: findings.data.meta.totalPages }), locale });
  }
  const neverScanned = summary.ok && summary.data.lastScannedAt === null;
  const emptyReason = neverScanned ? 'notScanned' : 'empty';

  return (
    <div className="container page">
      <div className={styles.header}>
        <div>
          <h1 className="pageTitle">{t('alerts.title')}</h1>
          <p className="pageIntro">{t('alerts.intro')}</p>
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
            <Notice title={t(`alerts.${emptyReason}.title`)}>
              <p>{t(`alerts.${emptyReason}.body`)}</p>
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
