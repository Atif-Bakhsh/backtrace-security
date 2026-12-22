import Link from 'next/link';
import type { FindingsQuery, Repository } from '@/lib/api/types';
import { buildAlertsHref, SEVERITIES } from '@/lib/findings';
import { FilterSelect } from './FilterSelect';
import { SEVERITY_LABELS } from './SeverityLabel';
import styles from './FindingsFilters.module.css';

const STATUSES = [
  { status: 'open', label: 'Open' },
  { status: 'resolved', label: 'Resolved' },
  { status: undefined, label: 'All' },
] as const;

type FindingsFiltersProps = { query: FindingsQuery; repositories: Repository[] };

export function FindingsFilters({ query, repositories }: FindingsFiltersProps) {
  return (
    <div className={styles.filters}>
      <nav aria-label="Status">
        <ul className={styles.statuses}>
          {STATUSES.map(({ status, label }) => (
            <li key={label}>
              <Link
                className={styles.status}
                href={buildAlertsHref(query, { status })}
                scroll={false}
                aria-current={query.status === status ? 'true' : undefined}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.selects}>
        <FilterSelect
          label="Severity"
          value={query.severity ?? ''}
          options={[
            { value: '', label: 'Any', href: buildAlertsHref(query, { severity: undefined }) },
            ...SEVERITIES.map((severity) => ({
              value: severity,
              label: SEVERITY_LABELS[severity],
              href: buildAlertsHref(query, { severity }),
            })),
          ]}
        />
        <FilterSelect
          label="Repository"
          value={query.repositoryId ?? ''}
          options={[
            { value: '', label: 'Any', href: buildAlertsHref(query, { repositoryId: undefined }) },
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
