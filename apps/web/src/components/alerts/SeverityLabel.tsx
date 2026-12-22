import type { Severity } from '@/lib/api/types';
import styles from './SeverityLabel.module.css';

const LEVELS: Record<Severity, number> = { critical: 4, high: 3, moderate: 2, low: 1, unknown: 0 };
const BARS = [1, 2, 3, 4];

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  moderate: 'Moderate',
  low: 'Low',
  unknown: 'Unknown',
};

export function SeverityLabel({ severity }: { severity: Severity }) {
  return (
    <span className={styles.severity}>
      <svg width="15" height="12" viewBox="0 0 15 12" fill="currentColor" aria-hidden>
        {BARS.map((bar) => (
          <rect
            key={bar}
            x={(bar - 1) * 4}
            y={12 - bar * 3}
            width="2.5"
            height={bar * 3}
            rx="0.75"
            opacity={bar <= LEVELS[severity] ? 1 : 0.25}
          />
        ))}
      </svg>
      {SEVERITY_LABELS[severity]}
    </span>
  );
}
