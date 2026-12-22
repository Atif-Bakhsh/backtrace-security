import type { ReactNode } from 'react';
import Link from 'next/link';
import { CommitLabel } from '@/components/ui/CommitLabel';
import type { DependencyChange } from '@/lib/api/types';
import { summarizeChange } from '@/lib/changes';
import { formatDate, formatTime, pluralize } from '@/lib/format';
import { buildSearchHref } from '@/lib/query';
import styles from './ChangeList.module.css';

const VISIBLE_VERSIONS = 6;

type VersionListProps = { label: string; children: ReactNode[] };

function VersionList({ label, children }: VersionListProps) {
  if (children.length === 0) return null;
  const hidden = children.slice(VISIBLE_VERSIONS);
  return (
    <div className={styles.group}>
      <h4 className={styles.groupLabel}>{label}</h4>
      <div className={styles.versions}>
        <ul>{children.slice(0, VISIBLE_VERSIONS)}</ul>
        {hidden.length > 0 && (
          <details>
            <summary className={styles.more}>{hidden.length} more</summary>
            <ul>{hidden}</ul>
          </details>
        )}
      </div>
    </div>
  );
}

function VersionLink({ packageName, version }: { packageName: string; version: string }) {
  return (
    <Link className={styles.version} href={buildSearchHref({ packageName, version })}>
      {version}
    </Link>
  );
}

function ChangeItem({ change }: { change: DependencyChange }) {
  const { commit } = change;
  const { updated, added, removed, unlistedCount } = summarizeChange(change);
  const isEmpty = change.addedCount + change.removedCount === 0;

  return (
    <li className={styles.change}>
      <div className={styles.when}>
        <time dateTime={commit.committedAt}>
          {formatDate(commit.committedAt)}
          <span className={styles.time}>{formatTime(commit.committedAt)}</span>
        </time>
      </div>
      <div className={styles.commit}>
        <h3 className={styles.subject}>{commit.subject}</h3>
        <p className="muted">
          <CommitLabel commit={commit} /> by {commit.authorName}
        </p>
      </div>
      <div>
        <VersionList label="Updated">
          {updated.map(({ packageName, from, to }) => (
            <li key={packageName}>
              {packageName} <VersionLink packageName={packageName} version={from} />
              <span aria-label="to"> → </span>
              <VersionLink packageName={packageName} version={to} />
            </li>
          ))}
        </VersionList>
        <VersionList label="Added">
          {added.map((item) => (
            <li key={`${item.packageName}@${item.version}`}>
              {item.packageName} <VersionLink {...item} />
            </li>
          ))}
        </VersionList>
        <VersionList label="Removed">
          {removed.map((item) => (
            <li key={`${item.packageName}@${item.version}`}>
              {item.packageName} <VersionLink {...item} />
            </li>
          ))}
        </VersionList>
        {unlistedCount > 0 && (
          <p className="muted">
            {pluralize(unlistedCount, 'more package version')} changed in this commit.
          </p>
        )}
        {isEmpty && <p className="muted">No package versions changed.</p>}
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
