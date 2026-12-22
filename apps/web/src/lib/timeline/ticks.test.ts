import { describe, expect, it } from 'vitest';
import { describeDomain, getTicks } from './ticks';

const labels = (start: number, end: number) => getTicks({ start, end }).map(({ label }) => label);

describe('getTicks', () => {
  it('uses hours for a single day and names midnight by date', () => {
    expect(labels(Date.UTC(2025, 8, 8, 13), Date.UTC(2025, 8, 9, 2))).toEqual([
      '15:00',
      '18:00',
      '21:00',
      '9 Sep',
    ]);
  });

  it('uses calendar months, which differ in length', () => {
    expect(labels(Date.UTC(2025, 0, 10), Date.UTC(2025, 5, 20))).toEqual([
      'Feb 2025',
      'Mar 2025',
      'Apr 2025',
      'May 2025',
      'Jun 2025',
    ]);
  });

  it('uses years for a stay of eight years', () => {
    expect(labels(Date.UTC(2017, 9, 1), Date.UTC(2026, 11, 23))).toEqual([
      '2020',
      '2022',
      '2024',
      '2026',
    ]);
  });

  it.each([1, 5, 20, 70, 300, 900, 4_000, 9_000])('never crowds a range of %i days', (days) => {
    const start = Date.UTC(2015, 4, 17, 7, 23);
    const ticks = getTicks({ start, end: start + days * 86_400_000 });
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    expect(ticks.length).toBeLessThanOrEqual(8);
    const gaps = ticks.slice(1).map((tick, index) => tick.position - (ticks[index]?.position ?? 0));
    expect(Math.min(...gaps)).toBeGreaterThan(0.1);
  });
});

describe('labels on a narrow chart', () => {
  const narrow = (start: number, end: number) =>
    getTicks({ start, end })
      .filter(({ isLabeledWhenNarrow }) => isLabeledWhenNarrow)
      .map(({ label }) => label);

  it('keeps the days and drops the hours between them', () => {
    expect(narrow(Date.UTC(2025, 8, 8, 9), Date.UTC(2025, 8, 10, 14))).toEqual(['9 Sep', '10 Sep']);
  });

  it('keeps every label when there are only a few', () => {
    expect(narrow(Date.UTC(2025, 8, 8, 12, 41), Date.UTC(2025, 8, 8, 20, 58))).toEqual([
      '15:00',
      '18:00',
    ]);
  });
});

describe('describeDomain', () => {
  it('collapses a range within one day', () => {
    expect(describeDomain({ start: Date.UTC(2025, 8, 8, 1), end: Date.UTC(2025, 8, 8, 9) })).toBe(
      '8 Sep 2025, UTC',
    );
  });
});
