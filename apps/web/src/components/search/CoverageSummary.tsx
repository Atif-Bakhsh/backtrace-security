import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { Coverage } from '@/lib/api/types';
import { formatDateTime, formatNumber } from '@/lib/format';
import { describeCoverage, describeGaps, groupGaps } from '@/lib/incident';
import styles from './CoverageSummary.module.css';

export function CoverageSummary({ coverage }: { coverage: Coverage }) {
  const copy = useCopy();
  const { t, locale } = copy;
  const { checkedAt } = coverage;
  const repositoriesWithGaps = groupGaps(coverage.gaps);
  const count = repositoriesWithGaps.length;

  return (
    <section className={styles.coverage} aria-label={t('search.coverage.label')}>
      <p>
        {describeCoverage(coverage, copy)}{' '}
        {count === 0
          ? t('search.coverage.complete')
          : t('search.coverage.incomplete', { count, n: formatNumber(count) })}
      </p>
      {count > 0 && (
        <ul className={styles.gaps}>
          {repositoriesWithGaps.map(({ repositoryId, fullName, reasons }) => (
            <li key={repositoryId} className={styles.gap}>
              <Link className={styles.repository} href={`/repositories/${repositoryId}`}>
                <bdi>{fullName}</bdi>
              </Link>
              <span>{describeGaps(reasons, copy)}</span>
            </li>
          ))}
        </ul>
      )}
      {checkedAt && (
        <p className={styles.checked}>
          {t.rich('search.coverage.checked', {
            date: formatDateTime(checkedAt, locale),
            time: (chunks) => <span className="mono">{chunks}</span>,
          })}
        </p>
      )}
    </section>
  );
}
