import type { FindingsSummary } from '@/lib/api/types';
import { formatDateTime, pluralize } from '@/lib/format';
import { SEVERITIES } from '@/lib/findings';
import { SeverityLabel } from './SeverityLabel';
import styles from './FindingsOverview.module.css';

export function FindingsOverview({ summary }: { summary: FindingsSummary }) {
  const { open, lastScannedAt } = summary;
  return (
    <section className={styles.overview} aria-label="Open findings by severity">
      <dl className={styles.counts}>
        {SEVERITIES.map((severity) => (
          <div key={severity} className={styles.count}>
            <dt>
              <SeverityLabel severity={severity} />
            </dt>
            <dd>{open[severity]}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.note}>
        {pluralize(open.total, 'open finding')}, {open.malware} reported as malware.{' '}
        {lastScannedAt ? (
          <>
            Scan results are from <span className="mono">{formatDateTime(lastScannedAt)}</span> or
            later.
          </>
        ) : (
          'No scan has finished yet.'
        )}
      </p>
    </section>
  );
}
