import type { Metadata } from 'next';
import { AttackList } from '@/components/attacks/AttackList';
import { Figures } from '@/components/overview/Figures';
import { Headline } from '@/components/overview/Headline';
import { IncompleteRepositories } from '@/components/overview/IncompleteRepositories';
import { TopFindings } from '@/components/overview/TopFindings';
import { AutoRefresh } from '@/components/ui/AutoRefresh';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorNotice, Notice } from '@/components/ui/Notice';
import { getCopy } from '@/i18n/copy';
import {
  getFindingsSummary,
  listFindings,
  listKnownAttacks,
  listRepositories,
} from '@/lib/api/client';
import { summarizeAttacks } from '@/lib/overview';
import { isInProgress } from '@/lib/repository';
import styles from './page.module.css';

const TOP_FINDINGS = {
  page: 1,
  limit: 50,
  status: 'open',
  orderBy: 'severity',
  order: 'desc',
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getCopy();
  return { title: t('overview.title') };
}

export default async function OverviewPage() {
  const [copy, attacks, repositories, summary, findings] = await Promise.all([
    getCopy(),
    listKnownAttacks(),
    listRepositories(),
    getFindingsSummary(),
    listFindings(TOP_FINDINGS),
  ]);
  const { t } = copy;
  const plainTitle = <h1 className="pageTitle">{t('overview.title')}</h1>;

  if (repositories.ok && repositories.data.items.length === 0) {
    return (
      <div className="container page">
        {plainTitle}
        <div className={styles.notice}>
          <Notice title={t('overview.empty.title')}>
            <p>{t('overview.empty.body')}</p>
          </Notice>
        </div>
        <p className={styles.notice}>
          <ButtonLink href="/repositories" variant="primary">
            {t('overview.empty.action')}
          </ButtonLink>
        </p>
      </div>
    );
  }

  // When nothing answers, one notice says it better than four.
  if (!attacks.ok && !repositories.ok && !summary.ok && !findings.ok) {
    return (
      <div className="container page">
        {plainTitle}
        <div className={styles.notice}>
          <ErrorNotice error={attacks.error} />
        </div>
      </div>
    );
  }

  const hasSearched = attacks.ok && attacks.data.coverage.repositoriesSearched > 0;

  return (
    <div className="container page">
      {attacks.ok ? (
        <Headline summary={summarizeAttacks(attacks.data, copy)} />
      ) : (
        <>
          {plainTitle}
          <div className={styles.notice}>
            <ErrorNotice error={attacks.error} />
          </div>
        </>
      )}

      <Figures
        repositories={repositories.ok ? repositories.data.items : null}
        open={summary.ok ? summary.data.open : null}
      />

      {/* Before the first search every attack would read "Not found", which nobody has checked. */}
      {hasSearched && (
        <section className={styles.section}>
          <h2 className={styles.heading}>{t('overview.attacks.heading')}</h2>
          <AttackList attacks={attacks.data.items} coverage={attacks.data.coverage} />
        </section>
      )}

      <section className={styles.section}>
        <h2 className={styles.heading}>{t('overview.attention.heading')}</h2>
        {findings.ok ? (
          <TopFindings findings={findings.data} summary={summary.ok ? summary.data : null} />
        ) : (
          <ErrorNotice error={findings.error} />
        )}
        {repositories.ok ? (
          <IncompleteRepositories repositories={repositories.data.items} />
        ) : (
          <div className={styles.notice}>
            <ErrorNotice error={repositories.error} />
          </div>
        )}
      </section>
      {repositories.ok && repositories.data.items.some(isInProgress) && <AutoRefresh />}
    </div>
  );
}
