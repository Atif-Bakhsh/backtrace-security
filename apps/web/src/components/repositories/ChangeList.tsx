import type { ReactNode } from 'react';
import { CommitLabel } from '@/components/ui/CommitLabel';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { DependencyChange, PackageVersion } from '@/lib/api/types';
import { isolate } from '@/lib/bidi';
import { summarizeChange } from '@/lib/changes';
import { formatDate, formatNumber, formatTime } from '@/lib/format';
import { buildSearchHref } from '@/lib/query';
import styles from './ChangeList.module.css';

const VISIBLE_VERSIONS = 6;

type VersionListProps = { label: string; children: ReactNode[] };

function VersionList({ label, children }: VersionListProps) {
  const { t } = useCopy();
  if (children.length === 0) return null;
  const hidden = children.slice(VISIBLE_VERSIONS);
  return (
    <div className={styles.group}>
      <h4 className={styles.groupLabel}>{label}</h4>
      <div className={styles.versions}>
        <ul>{children.slice(0, VISIBLE_VERSIONS)}</ul>
        {hidden.length > 0 && (
          <details>
            <summary className={styles.more}>
              {t('repositories.changes.more', { n: formatNumber(hidden.length) })}
            </summary>
            <ul>{hidden}</ul>
          </details>
        )}
      </div>
    </div>
  );
}

function VersionLink({ packageName, version }: PackageVersion) {
  return (
    <Link className={styles.version} href={buildSearchHref({ packageName, version })}>
      {version}
    </Link>
  );
}

function VersionItem({ packageName, version }: PackageVersion) {
  return (
    <li>
      <bdi>
        {packageName} <VersionLink packageName={packageName} version={version} />
      </bdi>
    </li>
  );
}

function ChangeItem({ change }: { change: DependencyChange }) {
  const { t, locale } = useCopy();
  const { commit } = change;
  const { updated, added, removed, unlistedCount } = summarizeChange(change);
  const isEmpty = change.addedCount + change.removedCount === 0;

  return (
    <li className={styles.change}>
      <div className={styles.when}>
        <time dateTime={commit.committedAt}>
          {formatDate(commit.committedAt, locale)}
          <span className={styles.time}>{formatTime(commit.committedAt)}</span>
        </time>
      </div>
      <div className={styles.commit}>
        <h3 className={styles.subject}>
          <bdi>{commit.subject}</bdi>
        </h3>
        <p className="muted">
          <CommitLabel commit={commit} />{' '}
          {t('common.commit.by', { author: isolate(commit.authorName, locale) })}
        </p>
      </div>
      <div>
        <VersionList label={t('repositories.changes.updated')}>
          {updated.map(({ packageName, from, to }) => (
            <li key={packageName}>
              <bdi dir="ltr">
                {packageName} <VersionLink packageName={packageName} version={from} />
                <span role="img" aria-label={t('repositories.changes.to')}>
                  {' → '}
                </span>
                <VersionLink packageName={packageName} version={to} />
              </bdi>
            </li>
          ))}
        </VersionList>
        <VersionList label={t('repositories.changes.added')}>
          {added.map((item) => (
            <VersionItem key={`${item.packageName}@${item.version}`} {...item} />
          ))}
        </VersionList>
        <VersionList label={t('repositories.changes.removed')}>
          {removed.map((item) => (
            <VersionItem key={`${item.packageName}@${item.version}`} {...item} />
          ))}
        </VersionList>
        {unlistedCount > 0 && (
          <p className="muted">
            {t('repositories.changes.unlisted', {
              count: unlistedCount,
              n: formatNumber(unlistedCount),
            })}
          </p>
        )}
        {isEmpty && <p className="muted">{t('repositories.changes.none')}</p>}
      </div>
    </li>
  );
}

export function ChangeList({ changes }: { changes: DependencyChange[] }) {
  return (
    <ol>
      {changes.map((change) => (
        <ChangeItem key={change.commit.sha} change={change} />
      ))}
    </ol>
  );
}
