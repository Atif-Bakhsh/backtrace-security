import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { FindingsQuery, Repository } from '@/lib/api/types';
import { buildAlertsHref, SEVERITIES } from '@/lib/findings';
import { FilterSelect } from './FilterSelect';
import styles from './FindingsFilters.module.css';

const STATUSES = [
  { status: 'open', label: 'open' },
  { status: 'resolved', label: 'resolved' },
  { status: undefined, label: 'all' },
] as const;

type FindingsFiltersProps = { query: FindingsQuery; repositories: Repository[] };

export function FindingsFilters({ query, repositories }: FindingsFiltersProps) {
  const { t } = useCopy();
  return (
    <div className={styles.filters}>
      <nav aria-label={t('alerts.filters.status')}>
        <ul className={styles.statuses}>
          {STATUSES.map(({ status, label }) => (
            <li key={label}>
              <Link
                className={styles.status}
                href={buildAlertsHref(query, { status })}
                scroll={false}
                aria-current={query.status === status ? 'true' : undefined}
              >
                {t(`alerts.filters.${label}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.selects}>
        <FilterSelect
          label={t('alerts.filters.severity')}
          value={query.severity ?? ''}
          options={[
            {
              value: '',
              label: t('alerts.filters.any'),
              href: buildAlertsHref(query, { severity: undefined }),
            },
            ...SEVERITIES.map((severity) => ({
              value: severity,
              label: t(`common.severity.${severity}`),
              href: buildAlertsHref(query, { severity }),
            })),
          ]}
        />
        <FilterSelect
          label={t('alerts.filters.repository')}
          value={query.repositoryId ?? ''}
          options={[
            {
              value: '',
              label: t('alerts.filters.any'),
              href: buildAlertsHref(query, { repositoryId: undefined }),
            },
            ...repositories.map(({ id, fullName }) => ({
              value: id,
              label: fullName,
              href: buildAlertsHref(query, { repositoryId: id }),
            })),
          ]}
        />
      </div>
    </div>
  );
}
