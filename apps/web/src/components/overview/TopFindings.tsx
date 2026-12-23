import { SeverityLabel } from '@/components/alerts/SeverityLabel';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { Finding, FindingsSummary, Page } from '@/lib/api/types';
import { formatNumber } from '@/lib/format';
import { mostSevere } from '@/lib/overview';
import { buildSearchHref } from '@/lib/query';
import styles from './Attention.module.css';

function FindingItem({ finding }: { finding: Finding }) {
  const { packageName, version, repository, advisory } = finding;
  return (
    <li className={styles.finding}>
      <SeverityLabel severity={advisory.severity} />
      <div>
        <Link className={styles.name} href={buildSearchHref({ packageName, version })}>
          <bdi>
            {packageName} {version}
          </bdi>
        </Link>
        <p className="muted">
          <bdi lang="en">{advisory.summary}</bdi>
        </p>
      </div>
      <Link className={`${styles.name} muted`} href={`/alerts?repositoryId=${repository.id}`}>
        <bdi>{repository.fullName}</bdi>
      </Link>
    </li>
  );
}

const SHOWN = 5;

type TopFindingsProps = { findings: Page<Finding>; summary: FindingsSummary | null };

export function TopFindings({ findings: { items, meta }, summary }: TopFindingsProps) {
  const { t } = useCopy();
  const unscanned = summary?.unscannedRepositoryCount ?? 0;
  if (items.length === 0) {
    return (
      <p className="muted">
        {t(`overview.attention.${summary?.lastScannedAt === null ? 'notScanned' : 'noFindings'}`)}{' '}
        {unscanned > 0 &&
          t('alerts.overview.unscanned', { count: unscanned, n: formatNumber(unscanned) })}
      </p>
    );
  }
  return (
    <>
      <h3 className={styles.subheading}>{t('overview.attention.findings')}</h3>
      <ul>
        {mostSevere(items, SHOWN).map((finding) => (
          <FindingItem key={finding.id} finding={finding} />
        ))}
      </ul>
      <Link className={styles.all} href="/alerts">
        {t('overview.attention.allFindings', { n: formatNumber(meta.total) })}
      </Link>
    </>
  );
}
