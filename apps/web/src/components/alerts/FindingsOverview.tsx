import type { ReactNode } from 'react';
import { useCopy } from '@/i18n/copy';
import type { FindingsSummary } from '@/lib/api/types';
import { SEVERITIES } from '@/lib/findings';
import { formatCount, formatDateTime, formatNumber } from '@/lib/format';
import { SeverityLabel } from './SeverityLabel';
import styles from './FindingsOverview.module.css';

export function FindingsOverview({ summary }: { summary: FindingsSummary }) {
  const copy = useCopy();
  const { t, locale } = copy;
  const { open, lastScannedAt, unscannedRepositoryCount: unscanned } = summary;
  return (
    <section className={styles.overview} aria-label={t('alerts.overview.label')}>
      <dl className={styles.counts}>
        {SEVERITIES.map((severity) => (
          <div key={severity} className={styles.count}>
            <dt>
              <SeverityLabel severity={severity} />
            </dt>
            <dd>{formatNumber(open[severity])}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.note}>
        {t('alerts.overview.total', {
          findings: formatCount(open.total, 'count.openFinding', copy),
          count: open.malware,
          n: formatNumber(open.malware),
        })}{' '}
        {lastScannedAt
          ? t.rich('alerts.overview.scannedAt', {
              when: formatDateTime(lastScannedAt, locale),
              date: (chunks: ReactNode) => <span className="mono">{chunks}</span>,
            })
          : t('alerts.overview.neverScanned')}{' '}
        {lastScannedAt &&
          unscanned > 0 &&
          t('alerts.overview.unscanned', { count: unscanned, n: formatNumber(unscanned) })}
      </p>
    </section>
  );
}
