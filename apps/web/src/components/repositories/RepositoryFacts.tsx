import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Repository } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';
import { OpenFindings } from './OpenFindings';
import { RepositoryStatusText } from './RepositoryStatusText';
import styles from './RepositoryFacts.module.css';

const formatOptionalDate = (date: string | null) => (date ? formatDateTime(date) : 'Never');

export function RepositoryFacts({ repository }: { repository: Repository }) {
  const { id, openFindingCount } = repository;
  const facts: [label: string, value: ReactNode][] = [
    ['Status', <RepositoryStatusText key="status" repository={repository} />],
    [
      'Default branch',
      <span key="branch" className="mono">
        {repository.defaultBranch ?? 'Not known yet'}
      </span>,
    ],
    ['Lockfiles', repository.lockfileCount],
    ['Lockfile versions read', repository.snapshotCount.toLocaleString('en-US')],
    [
      'Open findings',
      openFindingCount > 0 ? (
        <Link key="findings" className={styles.link} href={`/alerts?repositoryId=${id}`}>
          <OpenFindings repository={repository} />
        </Link>
      ) : (
        <OpenFindings key="findings" repository={repository} />
      ),
    ],
    [
      'Last indexed',
      <span key="indexed" className="mono">
        {formatOptionalDate(repository.indexedAt)}
      </span>,
    ],
    [
      'History checked',
      <span key="checked" className="mono">
        {formatOptionalDate(repository.checkedAt)}
      </span>,
    ],
    [
      'Last scanned',
      <span key="scanned" className="mono">
        {formatOptionalDate(repository.lastScannedAt)}
      </span>,
    ],
  ];

  return (
    <dl className={styles.facts}>
      {facts.map(([label, value]) => (
        <div key={label} className={styles.fact}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
