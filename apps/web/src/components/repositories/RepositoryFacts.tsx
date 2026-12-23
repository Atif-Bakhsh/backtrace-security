import type { ReactNode } from 'react';
import { useCopy } from '@/i18n/copy';
import type { Repository } from '@/lib/api/types';
import { formatDateTime, formatNumber } from '@/lib/format';
import { OpenFindings } from './OpenFindings';
import { RepositoryStatusText } from './RepositoryStatusText';
import styles from './RepositoryFacts.module.css';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.fact}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function DateFact({ label, date }: { label: string; date: string | null }) {
  const { t, locale } = useCopy();
  return (
    <Fact label={label}>
      <span className="mono">{date ? formatDateTime(date, locale) : t('common.never')}</span>
    </Fact>
  );
}

export function RepositoryFacts({ repository }: { repository: Repository }) {
  const { t } = useCopy();
  const { id, defaultBranch, openFindingCount, lastScannedAt } = repository;

  return (
    <dl className={styles.facts}>
      <Fact label={t('repositories.detail.facts.status')}>
        <RepositoryStatusText repository={repository} />
      </Fact>
      <Fact label={t('repositories.detail.facts.defaultBranch')}>
        {defaultBranch ? (
          <bdi className="mono">{defaultBranch}</bdi>
        ) : (
          t('repositories.detail.facts.unknownBranch')
        )}
      </Fact>
      <Fact label={t('repositories.detail.facts.lockfiles')}>
        {formatNumber(repository.lockfileCount)}
      </Fact>
      <Fact label={t('repositories.detail.facts.versions')}>
        {formatNumber(repository.snapshotCount)}
      </Fact>
      <Fact label={t('repositories.detail.facts.findings')}>
        <OpenFindings repositoryId={id} count={openFindingCount} lastScannedAt={lastScannedAt} />
      </Fact>
      <DateFact label={t('repositories.detail.facts.indexed')} date={repository.indexedAt} />
      <DateFact label={t('repositories.detail.facts.checked')} date={repository.checkedAt} />
      <DateFact label={t('repositories.detail.facts.scanned')} date={lastScannedAt} />
    </dl>
  );
}
