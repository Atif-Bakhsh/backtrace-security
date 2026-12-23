'use client';

import { useMemo, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useCopy } from '@/i18n/copy';
import type { Exposure } from '@/lib/api/types';
import { formatDateTime, formatNumber } from '@/lib/format';
import {
  findNextEvent,
  getDomain,
  getEvents,
  snapToShortStay,
  stepTime,
  toFraction,
  toStay,
  type Direction,
} from '@/lib/timeline/scale';
import { describeMoment } from '@/lib/timeline/state';
import { describeDomain, getTicks } from '@/lib/timeline/ticks';
import { TimelineRow } from './TimelineRow';
import styles from './Timeline.module.css';

const SLIDER_MAX = 1_000;
const COLLAPSED_ROWS = 10;

const STEP_KEYS: Partial<Record<string, Direction>> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};
const EVENT_KEYS: Partial<Record<string, Direction>> = { PageDown: -1, PageUp: 1 };

type TimelineProps = {
  exposures: Exposure[];
  /** Supplied by the server so that both renders draw the same axis. */
  now: number;
  initialTime?: number;
};

export function Timeline({ exposures, now, initialTime }: TimelineProps) {
  const copy = useCopy();
  const { t, locale } = copy;
  const { stays, domain, events, ticks } = useMemo(() => {
    const stays = exposures.map(toStay);
    const domain = getDomain(stays, now);
    return { stays, domain, events: getEvents(stays), ticks: getTicks(domain, locale) };
  }, [exposures, now, locale]);

  const [time, setTime] = useState(initialTime ?? domain.end);
  const [isExpanded, setIsExpanded] = useState(false);

  const position = toFraction(time, domain);
  const moment = formatDateTime(time, locale);
  const statement = describeMoment(exposures, time, copy);
  const previousEvent = findNextEvent(time, events, -1);
  const nextEvent = findNextEvent(time, events, 1);
  const rows = isExpanded ? exposures : exposures.slice(0, COLLAPSED_ROWS);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const fraction = event.target.valueAsNumber / SLIDER_MAX;
    const target = domain.start + fraction * (domain.end - domain.start);
    setTime(snapToShortStay(target, stays, domain));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const step = STEP_KEYS[event.key];
    const jump = EVENT_KEYS[event.key];
    if (!step && !jump) return;
    event.preventDefault();
    if (step) setTime(stepTime(time, step, events, domain));
    if (jump) setTime(findNextEvent(time, events, jump) ?? time);
  }

  return (
    <div className={styles.timeline}>
      <div className={styles.header}>
        <p className={styles.readout} data-many={exposures.length > 2 || undefined}>
          <span className={styles.moment}>{moment}</span> <span>{statement}</span>
        </p>
        <div className={styles.controls}>
          <Button
            aria-label={t('timeline.previous')}
            title={t('timeline.previous')}
            disabled={previousEvent === undefined}
            onClick={() => previousEvent !== undefined && setTime(previousEvent)}
          >
            <ChevronLeft size={16} aria-hidden />
          </Button>
          <Button
            aria-label={t('timeline.next')}
            title={t('timeline.next')}
            disabled={nextEvent === undefined}
            onClick={() => nextEvent !== undefined && setTime(nextEvent)}
          >
            <ChevronRight size={16} aria-hidden />
          </Button>
        </div>
      </div>

      <div className={styles.chart}>
        <ul className={styles.rows}>
          {rows.map((exposure) => (
            <TimelineRow key={exposure.id} exposure={exposure} domain={domain} time={time} />
          ))}
        </ul>
        <div className={styles.plot}>
          {ticks.map((tick) => (
            <span
              key={tick.time}
              className={styles.tick}
              data-narrow={tick.isLabeledWhenNarrow || undefined}
              style={{ left: `${tick.position * 100}%` }}
              aria-hidden
            >
              {tick.label}
            </span>
          ))}
          <input
            className={styles.slider}
            type="range"
            dir="ltr"
            min={0}
            max={SLIDER_MAX}
            value={Math.round(position * SLIDER_MAX)}
            aria-label={t('timeline.slider')}
            aria-valuetext={t('timeline.value', { moment, statement })}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
          />
          <span className={styles.playhead} style={{ left: `${position * 100}%` }} aria-hidden />
        </div>
      </div>

      <div className={styles.footer}>
        <p>
          {describeDomain(domain, copy)}. {t('timeline.hint')}
        </p>
        {exposures.length > COLLAPSED_ROWS && (
          <Button aria-expanded={isExpanded} onClick={() => setIsExpanded(!isExpanded)}>
            {isExpanded
              ? t('timeline.showFewer')
              : t('timeline.showAll', { n: formatNumber(exposures.length) })}
          </Button>
        )}
      </div>
    </div>
  );
}
