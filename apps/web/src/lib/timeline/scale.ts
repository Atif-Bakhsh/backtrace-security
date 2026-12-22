import type { Exposure } from '@/lib/api/types';

const HOUR = 3_600_000;
const EDGE_PADDING = 0.12;
const MIN_PADDING = HOUR;

/** Narrowest bar the chart draws, as a fraction of its width. */
export const MIN_BAR_FRACTION = 0.012;

export type Domain = { start: number; end: number };
export type Stay = {
  start: number;
  end: number | null;
  /** The real date may be earlier, because lockfile versions before it were not read. */
  startIsUpperBound: boolean;
  endIsUpperBound: boolean;
};
export type BarExtent = { left: number; width: number };

export function toStay(exposure: Exposure): Stay {
  return {
    start: Date.parse(exposure.introduced.committedAt),
    end: exposure.removed ? Date.parse(exposure.removed.committedAt) : null,
    startIsUpperBound: exposure.introducedOnOrBefore,
    endIsUpperBound: exposure.removedOnOrBefore,
  };
}

/** Pads around the data. While something is still present, the axis ends at `now`. */
export function getDomain(stays: Stay[], now: number): Domain {
  if (stays.length === 0) return { start: now - 24 * HOUR, end: now };

  const first = Math.min(...stays.map((stay) => stay.start));
  const last = Math.max(...stays.map((stay) => stay.end ?? now));
  const padding = Math.max((last - first) * EDGE_PADDING, MIN_PADDING);
  const isOpen = stays.some((stay) => stay.end === null);

  return { start: first - padding, end: isOpen ? last : last + padding };
}

export function toFraction(time: number, { start, end }: Domain): number {
  return Math.min(1, Math.max(0, (time - start) / (end - start)));
}

export function getBarExtent(stay: Stay, domain: Domain): BarExtent {
  const start = toFraction(stay.start, domain);
  const end = toFraction(stay.end ?? domain.end, domain);
  const width = Math.max(end - start, MIN_BAR_FRACTION);
  return { left: Math.min(start, 1 - width), width };
}

/**
 * A six hour stay on an eight year axis is drawn wider than it lasted, so most of its bar maps to
 * times when it was already gone. Pointing at such a bar selects the moment it began.
 */
export function snapToShortStay(time: number, stays: Stay[], domain: Domain): number {
  const position = toFraction(time, domain);
  for (const stay of stays) {
    const trueWidth = toFraction(stay.end ?? domain.end, domain) - toFraction(stay.start, domain);
    if (trueWidth >= MIN_BAR_FRACTION) continue;
    const { left, width } = getBarExtent(stay, domain);
    if (position >= left && position <= left + width) return stay.start;
  }
  return time;
}

export function getEvents(stays: Stay[]): number[] {
  const times = stays.flatMap(({ start, end }) => (end === null ? [start] : [start, end]));
  return [...new Set(times)].sort((a, b) => a - b);
}

export type Direction = 1 | -1;

export function findNextEvent(time: number, events: number[], direction: Direction) {
  return direction === 1
    ? events.find((event) => event > time)
    : events.findLast((event) => event < time);
}

const KEYBOARD_STEPS = 100;

/** Moves one step, but never past an event, so arrow keys cannot skip a short stay. */
export function stepTime(
  time: number,
  direction: Direction,
  events: number[],
  { start, end }: Domain,
): number {
  const step = (end - start) / KEYBOARD_STEPS;
  const target = Math.min(end, Math.max(start, time + direction * step));
  const event = findNextEvent(time, events, direction);
  if (event === undefined) return target;
  return direction === 1 ? Math.min(target, event) : Math.max(target, event);
}
