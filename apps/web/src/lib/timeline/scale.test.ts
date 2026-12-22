import { describe, expect, it } from 'vitest';
import {
  getBarExtent,
  getDomain,
  getEvents,
  MIN_BAR_FRACTION,
  snapToShortStay,
  stepTime,
  toFraction,
  type Stay,
} from './scale';

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 23);

const stay = (start: number, end: number | null): Stay => ({
  start,
  end,
  startIsUpperBound: false,
  endIsUpperBound: false,
});

const sixHours = stay(Date.UTC(2025, 8, 8, 14), Date.UTC(2025, 8, 8, 20));
const eightYears = stay(Date.UTC(2018, 9, 2), null);

describe('getDomain', () => {
  it('pads both sides of a closed stay', () => {
    const domain = getDomain([sixHours], NOW);
    expect(domain.start).toBe(sixHours.start - HOUR);
    expect(domain.end).toBe(Date.UTC(2025, 8, 8, 21));
  });

  it('ends at now while something is still present', () => {
    expect(getDomain([sixHours, eightYears], NOW).end).toBe(NOW);
  });

  it('gives a stay without length a usable range', () => {
    const domain = getDomain([stay(NOW, null)], NOW);
    expect(domain.end - domain.start).toBe(HOUR);
  });

  it('falls back to the last day when there is nothing to show', () => {
    expect(getDomain([], NOW)).toEqual({ start: NOW - 24 * HOUR, end: NOW });
  });
});

describe('getBarExtent', () => {
  const domain = getDomain([sixHours, eightYears], NOW);

  it('keeps a six hour stay visible next to an eight year stay', () => {
    expect(getBarExtent(sixHours, domain).width).toBe(MIN_BAR_FRACTION);
  });

  it('runs an open stay to the end of the axis', () => {
    const { left, width } = getBarExtent(eightYears, domain);
    expect(left + width).toBeCloseTo(1);
  });

  it('keeps a widened bar inside the chart', () => {
    const { left, width } = getBarExtent(stay(NOW - HOUR, null), domain);
    expect(left + width).toBeLessThanOrEqual(1);
  });
});

describe('snapToShortStay', () => {
  const stays = [sixHours, eightYears];
  const domain = getDomain(stays, NOW);

  it('selects the start of a stay that is drawn wider than it lasted', () => {
    const insideWidenedBar = sixHours.start + 10 * 24 * HOUR;
    expect(snapToShortStay(insideWidenedBar, stays, domain)).toBe(sixHours.start);
  });

  it('leaves other times alone', () => {
    const elsewhere = Date.UTC(2021, 0, 1);
    expect(snapToShortStay(elsewhere, stays, domain)).toBe(elsewhere);
  });
});

describe('stepTime', () => {
  const stays = [sixHours, eightYears];
  const domain = getDomain(stays, NOW);
  const events = getEvents(stays);

  it('stops at an event instead of stepping over it', () => {
    const justBefore = sixHours.start - HOUR;
    expect(stepTime(justBefore, 1, events, domain)).toBe(sixHours.start);
    expect(stepTime(sixHours.start, 1, events, domain)).toBe(sixHours.end);
    expect(stepTime(Date.UTC(2025, 8, 9), -1, events, domain)).toBe(sixHours.end);
  });

  it('moves by a fixed share of the axis and stays inside it', () => {
    const start = Date.UTC(2021, 0, 1);
    const moved =
      toFraction(stepTime(start, 1, events, domain), domain) - toFraction(start, domain);
    expect(moved).toBeCloseTo(0.01);
    expect(stepTime(domain.end, 1, events, domain)).toBe(domain.end);
  });
});
