import { CommitLabel } from '@/components/ui/CommitLabel';
import table from '@/components/ui/Table.module.css';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { PresentPackage, Repository } from '@/lib/api/types';
import { formatDate } from '@/lib/format';
import { buildSearchHref } from '@/lib/query';
import { OpenFindings } from './OpenFindings';
import styles from './PackageTable.module.css';

function dependencyKind(isDirect: boolean | null) {
  if (isDirect === null) return 'notRecorded';
  return isDirect ? 'direct' : 'indirect';
}

type PackageRowProps = { item: PresentPackage; repository: Repository };

function PackageRow({ item, repository }: PackageRowProps) {
  const { t, locale } = useCopy();
  const { packageName, version, introduced, lockfilePath } = item;
  const date = formatDate(introduced.committedAt, locale);
  const dependency = (
    <>
      {t(`repositories.packages.${dependencyKind(item.isDirect)}`)}
      {item.isDevOnly && (
        <span className={styles.secondary}>{t('repositories.packages.devOnly')}</span>
      )}
    </>
  );
  const findings = (
    <OpenFindings
      repositoryId={repository.id}
      count={item.openFindingCount}
      lastScannedAt={repository.lastScannedAt}
    />
  );
  const showLockfile = repository.lockfileCount > 1;

  return (
    <tr>
      <td>
        <Link className={styles.package} href={buildSearchHref({ packageName, version })}>
          <bdi>
            {packageName} {version}
          </bdi>
        </Link>
        {showLockfile && <bdi className={`${table.narrowOnly} ${styles.path}`}>{lockfilePath}</bdi>}
        <span className={table.narrowOnly}>{dependency}</span>
        <span className={table.narrowOnly}>{findings}</span>
      </td>
      <td className={table.wideOnly}>{dependency}</td>
      <td>
        <time dateTime={introduced.committedAt}>
          {item.introducedOnOrBefore ? t('repositories.packages.onOrBefore', { date }) : date}
        </time>
        <span className={styles.secondary}>
          <CommitLabel commit={introduced} />
        </span>
      </td>
      <td className={table.wideOnly}>{findings}</td>
      {showLockfile && (
        <td className={table.wideOnly}>
          <bdi className={styles.path}>{lockfilePath}</bdi>
        </td>
      )}
    </tr>
  );
}

type PackageTableProps = { packages: PresentPackage[]; repository: Repository };

export function PackageTable({ packages, repository }: PackageTableProps) {
  const { t } = useCopy();
  return (
    <table className={table.table}>
      <caption className="visuallyHidden">{t('repositories.packages.caption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('repositories.packages.package')}</th>
          <th scope="col" className={table.wideOnly}>
            {t('repositories.packages.dependency')}
          </th>
          <th scope="col">{t('repositories.packages.since')}</th>
          <th scope="col" className={table.wideOnly}>
            {t('repositories.packages.findings')}
          </th>
          {repository.lockfileCount > 1 && (
            <th scope="col" className={table.wideOnly}>
              {t('repositories.packages.lockfile')}
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {packages.map((item) => (
          <PackageRow key={item.id} item={item} repository={repository} />
        ))}
      </tbody>
    </table>
  );
}
