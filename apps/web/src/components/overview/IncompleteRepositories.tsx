import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { Repository } from '@/lib/api/types';
import { buildRepositoryHref, getHistoryGaps } from '@/lib/repository';
import styles from './Attention.module.css';

export function IncompleteRepositories({ repositories }: { repositories: Repository[] }) {
  const copy = useCopy();
  const incomplete = repositories
    .map((repository) => ({ repository, gaps: getHistoryGaps(repository, copy) }))
    .filter(({ gaps }) => gaps.length > 0);
  if (incomplete.length === 0) return null;

  return (
    <div className={styles.repositories}>
      <h3 className={styles.subheading}>{copy.t('overview.attention.repositories')}</h3>
      <ul>
        {incomplete.map(({ repository: { id, fullName }, gaps }) => (
          <li key={id} className={styles.repository}>
            <Link className={styles.name} href={buildRepositoryHref(id)}>
              <bdi>{fullName}</bdi>
            </Link>
            <p className="muted">{gaps.join(' ')}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
