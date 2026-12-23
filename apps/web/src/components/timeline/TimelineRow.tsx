import { useCopy } from '@/i18n/copy';
import type { Exposure } from '@/lib/api/types';
import { describeDuration } from '@/lib/incident';
import { getBarExtent, toFraction, toStay, type Domain } from '@/lib/timeline/scale';
import { getStateAt } from '@/lib/timeline/state';
import styles from './Timeline.module.css';

const ROOT_LOCKFILE = 'package-lock.json';

type TimelineRowProps = { exposure: Exposure; domain: Domain; time: number };

export function TimelineRow({ exposure, domain, time }: TimelineRowProps) {
  const copy = useCopy();
  const { packageName, version, repository, lockfilePath } = exposure;
  const stay = toStay(exposure);
  const state = getStateAt(stay, time);
  const { left, width } = getBarExtent(stay, domain);
  const elapsed = Math.min(1, Math.max(0, (toFraction(time, domain) - left) / width));
  const place =
    lockfilePath === ROOT_LOCKFILE ? repository.fullName : `${repository.fullName}/${lockfilePath}`;

  return (
    <li className={styles.row} data-state={state}>
      <div className={styles.label}>
        <span className={styles.version} dir="ltr">
          {packageName} {version}
        </span>
        <span className={styles.place} dir="ltr" title={place}>
          {place}
        </span>
      </div>
      <div className={styles.track} dir="ltr" aria-hidden>
        <div
          className={styles.bar}
          data-open-start={stay.startIsUpperBound || undefined}
          data-early-end={stay.endIsUpperBound || undefined}
          data-open-end={stay.end === null || undefined}
          style={{ left: `${left * 100}%`, width: `${width * 100}%` }}
        >
          <div className={styles.elapsed} style={{ width: `${elapsed * 100}%` }} />
        </div>
      </div>
      <div className={styles.state}>
        <span className={styles.stateName}>{copy.t(`timeline.state.${state}`)}</span>
        <span className={styles.duration}>{describeDuration(exposure, copy)}</span>
      </div>
    </li>
  );
}
