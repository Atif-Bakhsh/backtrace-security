import { useCopy } from '@/i18n/copy';
import type { Severity } from '@/lib/api/types';
import styles from './SeverityLabel.module.css';

const LEVELS: Record<Severity, number> = { critical: 4, high: 3, moderate: 2, low: 1, unknown: 0 };
const BARS = [1, 2, 3, 4];

export function SeverityLabel({ severity }: { severity: Severity }) {
  const { t } = useCopy();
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
      {t(`common.severity.${severity}`)}
    </span>
  );
}
