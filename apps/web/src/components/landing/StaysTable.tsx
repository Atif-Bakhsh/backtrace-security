import type { Exposure } from '@/lib/api/types';
import { formatDate } from '@/lib/format';
import styles from './StaysTable.module.css';

export function StaysTable({ stays }: { stays: Exposure[] }) {
  return (
    <table className={styles.table}>
      <caption className={styles.caption}>
        Rows stored for <span className="mono">debug</span> in{' '}
        <span className="mono">demo/storefront</span>
      </caption>
      <thead>
        <tr>
          <th scope="col">Version</th>
          <th scope="col">Introduced</th>
          <th scope="col">Removed</th>
        </tr>
      </thead>
      <tbody>
        {stays.map(({ id, version, introduced, removed }) => (
          <tr key={id}>
            <td>{version}</td>
            <td>{formatDate(introduced.committedAt)}</td>
            <td>{removed ? formatDate(removed.committedAt) : 'still present'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
