import table from '@/components/ui/Table.module.css';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { Repository } from '@/lib/api/types';
import { formatCount, formatDateTime, formatNumber } from '@/lib/format';
import { buildRepositoryHref, getHistoryGaps } from '@/lib/repository';
import { OpenFindings } from './OpenFindings';
import { RepositoryStatusText } from './RepositoryStatusText';
import styles from './RepositoryTable.module.css';

function RepositoryRow({ repository }: { repository: Repository }) {
  const copy = useCopy();
  const { t, locale } = copy;
  const { id, fullName, source, lockfileCount, snapshotCount, indexedAt } = repository;
  const [firstGap] = getHistoryGaps(repository, copy);
  const findings = (
    <OpenFindings
      repositoryId={id}
      count={repository.openFindingCount}
      lastScannedAt={repository.lastScannedAt}
    />
  );

  return (
    <tr>
      <td>
        <Link className={styles.name} href={buildRepositoryHref(id)}>
          <bdi>{fullName}</bdi>
        </Link>
        <span className={styles.source}>{t(`repositories.source.${source}`)}</span>
        {firstGap && <span className={styles.gap}>{firstGap}</span>}
        <span className={`${table.narrowOnly} muted`}>
          {t('repositories.table.read', {
            lockfiles: formatCount(lockfileCount, 'count.lockfile', copy),
            versions: formatCount(snapshotCount, 'count.version', copy),
          })}
        </span>
        <span className={table.narrowOnly}>{findings}</span>
      </td>
      <td>
        <RepositoryStatusText repository={repository} />
      </td>
      <td className={`${table.wideOnly} ${table.numeric}`}>{formatNumber(lockfileCount)}</td>
      <td className={`${table.wideOnly} ${table.numeric}`}>{formatNumber(snapshotCount)}</td>
      <td className={table.wideOnly}>{findings}</td>
      <td className={table.wideOnly}>
        <span className="mono">
          {indexedAt ? formatDateTime(indexedAt, locale) : t('common.never')}
        </span>
      </td>
    </tr>
  );
}

export function RepositoryTable({ repositories }: { repositories: Repository[] }) {
  const { t } = useCopy();
  return (
    <table className={table.table}>
      <caption className="visuallyHidden">{t('repositories.table.caption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('repositories.table.repository')}</th>
          <th scope="col">{t('repositories.table.status')}</th>
          <th scope="col" className={`${table.wideOnly} ${table.numeric}`}>
            {t('repositories.table.lockfiles')}
          </th>
          <th scope="col" className={`${table.wideOnly} ${table.numeric}`}>
            {t('repositories.table.versions')}
          </th>
          <th scope="col" className={table.wideOnly}>
            {t('repositories.table.findings')}
          </th>
          <th scope="col" className={table.wideOnly}>
            {t('repositories.table.lastIndexed')}
          </th>
        </tr>
      </thead>
      <tbody>
        {repositories.map((repository) => (
          <RepositoryRow key={repository.id} repository={repository} />
        ))}
      </tbody>
    </table>
  );
}
