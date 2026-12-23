import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { FindingsSummary, Repository } from '@/lib/api/types';
import { formatNumber } from '@/lib/format';
import styles from './Figures.module.css';

/** `null` means the request behind the figure failed, which must not read as zero. */
type FiguresProps = { repositories: Repository[] | null; open: FindingsSummary['open'] | null };

export function Figures({ repositories, open }: FiguresProps) {
  const { t } = useCopy();
  const versionsRead = repositories?.reduce((sum, { snapshotCount }) => sum + snapshotCount, 0);
  const figures = [
    { name: 'repositories', value: repositories?.length, href: '/repositories' },
    { name: 'versions', value: versionsRead, href: '/repositories' },
    { name: 'openFindings', value: open?.total, href: '/alerts' },
    { name: 'critical', value: open?.critical, href: '/alerts?severity=critical' },
  ] as const;

  return (
    <section className={styles.section} aria-label={t('overview.figures.label')}>
      <dl className={styles.figures}>
        {figures.map(({ name, value, href }) => (
          <div key={name} className={styles.figure}>
            <dt>{t(`overview.figures.${name}`)}</dt>
            <dd>
              {value === undefined ? (
                <span className={styles.unavailable}>{t('overview.figures.unavailable')}</span>
              ) : (
                <Link className={styles.link} href={href}>
                  {formatNumber(value)}
                </Link>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
