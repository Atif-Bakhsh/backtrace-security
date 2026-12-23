import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import { buildRepositoryHref, type RepositoryView } from '@/lib/repository';
import styles from './RepositoryViews.module.css';

const VIEWS = ['changes', 'packages'] as const satisfies RepositoryView[];

type RepositoryViewsProps = { repositoryId: string; current: RepositoryView };

export function RepositoryViews({ repositoryId, current }: RepositoryViewsProps) {
  const { t } = useCopy();
  return (
    <nav aria-label={t('repositories.views.label')}>
      <ul className={styles.views}>
        {VIEWS.map((view) => (
          <li key={view}>
            <Link
              className={styles.view}
              href={buildRepositoryHref(repositoryId, { view })}
              scroll={false}
              aria-current={view === current ? 'page' : undefined}
            >
              {t(`repositories.views.${view}`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
