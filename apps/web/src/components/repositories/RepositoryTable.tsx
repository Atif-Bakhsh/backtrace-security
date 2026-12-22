import Link from 'next/link';
import table from '@/components/ui/Table.module.css';
import type { Repository } from '@/lib/api/types';
import { formatDateTime, pluralize } from '@/lib/format';
import { getHistoryGaps } from '@/lib/repository';
import { OpenFindings } from './OpenFindings';
import { RepositoryStatusText } from './RepositoryStatusText';
import styles from './RepositoryTable.module.css';

function RepositoryRow({ repository }: { repository: Repository }) {
  const { id, fullName, source, lockfileCount, snapshotCount } = repository;
  const [firstGap] = getHistoryGaps(repository);
  const indexedAt = repository.indexedAt ? formatDateTime(repository.indexedAt) : 'Never';

  return (
    <tr>
      <td>
        <Link className={styles.name} href={`/repositories/${id}`}>
          {fullName}
        </Link>
        <span className={styles.source}>
          {source === 'demo' ? 'Sample repository' : 'Public on GitHub'}
        </span>
        {firstGap && <span className={styles.gap}>{firstGap}</span>}
        <span className={`${table.narrowOnly} muted`}>
          {pluralize(lockfileCount, 'lockfile')}, {pluralize(snapshotCount, 'version')} read
        </span>
        <span className={table.narrowOnly}>
          <OpenFindings repository={repository} />
        </span>
      </td>
      <td>
        <RepositoryStatusText repository={repository} />
      </td>
      <td className={`${table.wideOnly} ${table.numeric}`}>{lockfileCount}</td>
      <td className={`${table.wideOnly} ${table.numeric}`}>
        {snapshotCount.toLocaleString('en-US')}
      </td>
      <td className={table.wideOnly}>
        <OpenFindings repository={repository} />
      </td>
      <td className={`${table.wideOnly} mono`}>{indexedAt}</td>
    </tr>
  );
}

export function RepositoryTable({ repositories }: { repositories: Repository[] }) {
  return (
    <table className={table.table}>
      <caption className="visuallyHidden">Indexed repositories</caption>
      <thead>
        <tr>
          <th scope="col">Repository</th>
          <th scope="col">Status</th>
          <th scope="col" className={`${table.wideOnly} ${table.numeric}`}>
            Lockfiles
          </th>
          <th scope="col" className={`${table.wideOnly} ${table.numeric}`}>
            Versions read
          </th>
          <th scope="col" className={table.wideOnly}>
            Findings
          </th>
          <th scope="col" className={table.wideOnly}>
            Last indexed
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
