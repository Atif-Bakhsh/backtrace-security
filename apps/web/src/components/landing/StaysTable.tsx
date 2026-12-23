import { useCopy } from '@/i18n/copy';
import type { Exposure } from '@/lib/api/types';
import { formatDate } from '@/lib/format';
import styles from './StaysTable.module.css';

export function StaysTable({ stays }: { stays: Exposure[] }) {
  const { t, locale } = useCopy();
  return (
    <table className={styles.table}>
      <caption className={styles.caption}>
        {t.rich('landing.table.caption', {
          code: (chunks) => <bdi className="mono">{chunks}</bdi>,
        })}
      </caption>
      <thead>
        <tr>
          <th scope="col">{t('landing.table.version')}</th>
          <th scope="col">{t('landing.table.introduced')}</th>
          <th scope="col">{t('landing.table.removed')}</th>
        </tr>
      </thead>
      <tbody>
        {stays.map(({ id, version, introduced, removed }) => (
          <tr key={id}>
            <td>
              <bdi>{version}</bdi>
            </td>
            <td>{formatDate(introduced.committedAt, locale)}</td>
            <td>
              {removed ? formatDate(removed.committedAt, locale) : t('landing.table.present')}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
