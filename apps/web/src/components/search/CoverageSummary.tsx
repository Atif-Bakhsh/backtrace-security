import Link from 'next/link';
import type { Coverage } from '@/lib/api/types';
import { formatDateTime, pluralize } from '@/lib/format';
import { GAP_REASONS, groupGaps } from '@/lib/incident';
import styles from './CoverageSummary.module.css';

export function CoverageSummary({ coverage }: { coverage: Coverage }) {
  const { repositoriesSearched, repositoriesTotal, checkedAt } = coverage;
  const repositoriesWithGaps = groupGaps(coverage.gaps);
  const gapCount = repositoriesWithGaps.length;

  return (
    <section className={styles.coverage} aria-label="Coverage">
      <p>
        Searched {repositoriesSearched} of{' '}
        {pluralize(repositoriesTotal, 'repository', 'repositories')}, default branch only.{' '}
        {gapCount === 0
          ? 'No gaps in the history that was read.'
          : `The answer is incomplete for ${pluralize(gapCount, 'repository', 'repositories')}:`}
      </p>
      {gapCount > 0 && (
        <ul className={styles.gaps}>
          {repositoriesWithGaps.map(({ repositoryId, fullName, reasons }) => (
            <li key={repositoryId} className={styles.gap}>
              <Link className={styles.repository} href={`/repositories/${repositoryId}`}>
                {fullName}
              </Link>
              <span>{reasons.map((reason) => GAP_REASONS[reason]).join(' ')}</span>
            </li>
          ))}
        </ul>
      )}
      {checkedAt && (
        <p className={styles.checked}>
          History checked <span className="mono">{formatDateTime(checkedAt)}</span>
        </p>
      )}
    </section>
  );
}
