import type { Copy } from '@/i18n/copy';
import type { Locale } from '@/i18n/routing';
import { formatDate, formatTime, monthName } from '@/lib/format';
import { toFraction, type Domain } from './scale';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const MONTH = 30.44 * DAY;

const MAX_TICKS = 7;
/** Labels are centered on their tick, so ticks this close to an edge would spill out. */
const EDGE_FRACTION = 0.04;

type Unit = 'hour' | 'day' | 'month';
type Interval = { unit: Unit; count: number };

const INTERVALS: Interval[] = [
  { unit: 'hour', count: 1 },
  { unit: 'hour', count: 3 },
  { unit: 'hour', count: 6 },
  { unit: 'hour', count: 12 },
  { unit: 'day', count: 1 },
  { unit: 'day', count: 2 },
  { unit: 'day', count: 7 },
  { unit: 'day', count: 14 },
  { unit: 'month', count: 1 },
  { unit: 'month', count: 3 },
  { unit: 'month', count: 6 },
  { unit: 'month', count: 12 },
  { unit: 'month', count: 24 },
];
const LONGEST: Interval = { unit: 'month', count: 60 };

const DURATION: Record<Unit, number> = { hour: HOUR, day: DAY, month: MONTH };

export type Tick = {
  time: number;
  position: number;
  label: string;
  /** Narrow charts have room for every other label. */
  isLabeledWhenNarrow: boolean;
};

const MAX_NARROW_LABELS = 3;

/** Months vary in length, so they are counted on the calendar instead of in milliseconds. */
function getMonthTimes(count: number, { start, end }: Domain): number[] {
  const first = new Date(start);
  const firstMonth = first.getUTCFullYear() * 12 + first.getUTCMonth();
  const times: number[] = [];
  for (let month = Math.ceil(firstMonth / count) * count; ; month += count) {
    const time = Date.UTC(Math.floor(month / 12), month % 12);
    if (time > end) return times;
    if (time >= start) times.push(time);
  }
}

function getFixedTimes(size: number, { start, end }: Domain): number[] {
  const times: number[] = [];
  for (let time = Math.ceil(start / size) * size; time <= end; time += size) times.push(time);
  return times;
}

function formatTick(time: number, { unit, count }: Interval, locale: Locale): string {
  const date = new Date(time);
  const month = monthName(date.getUTCMonth(), locale);
  if (unit === 'month') {
    return count >= 12 ? String(date.getUTCFullYear()) : `${month} ${date.getUTCFullYear()}`;
  }
  const isMidnight = date.getUTCHours() === 0;
  return isMidnight ? `${date.getUTCDate()} ${month}` : formatTime(time);
}

/** Picks the finest calendar interval that keeps the axis to a readable number of labels. */
export function getTicks(domain: Domain, locale: Locale): Tick[] {
  const span = domain.end - domain.start;
  const interval =
    INTERVALS.find(({ unit, count }) => span / (DURATION[unit] * count) <= MAX_TICKS) ?? LONGEST;
  const { unit, count } = interval;
  const times =
    unit === 'month' ? getMonthTimes(count, domain) : getFixedTimes(DURATION[unit] * count, domain);

  const ticks = times
    .map((time) => ({
      time,
      position: toFraction(time, domain),
      label: formatTick(time, interval, locale),
    }))
    .filter(({ position }) => position >= EDGE_FRACTION && position <= 1 - EDGE_FRACTION);

  // Keep the labels that name a day. "12:00, 12:00, 12:00" says nothing on its own.
  const firstDated = Math.max(
    0,
    ticks.findIndex(({ time }) => time % DAY === 0),
  );
  return ticks.map((tick, index) => ({
    ...tick,
    isLabeledWhenNarrow: ticks.length <= MAX_NARROW_LABELS || (index - firstDated) % 2 === 0,
  }));
}

export function describeDomain({ start, end }: Domain, { t, locale }: Copy): string {
  const [from, to] = [formatDate(start, locale), formatDate(end, locale)];
  return from === to ? t('timeline.day', { day: from }) : t('timeline.range', { from, to });
}
