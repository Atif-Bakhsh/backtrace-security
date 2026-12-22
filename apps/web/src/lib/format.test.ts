import { describe, expect, it } from 'vitest';
import { formatDateTime, formatDuration, joinWords } from './format';

const HOUR = 3_600;
const DAY = 24 * HOUR;

describe('formatDateTime', () => {
  it('always uses UTC', () => {
    expect(formatDateTime('2025-09-08T23:30:00-02:00')).toBe('9 Sep 2025, 01:30 UTC');
  });
});

describe('formatDuration', () => {
  it.each([
    [30, 'under a minute'],
    [60, '1 minute'],
    [6 * HOUR + 13 * 60, '6 hours 13 minutes'],
    [6 * HOUR, '6 hours'],
    [DAY + 17 * HOUR, '1 day 17 hours'],
    [45 * DAY, '45 days'],
    [200 * DAY, '6 months'],
    [365.25 * DAY, '1 year'],
    [365 * DAY, '11 months'],
    [8.25 * 365.25 * DAY, '8 years 3 months'],
  ])('formats %d seconds as %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });
});

describe('joinWords', () => {
  it('reads as a list', () => {
    expect(joinWords(['a'])).toBe('a');
    expect(joinWords(['a', 'b'])).toBe('a and b');
    expect(joinWords(['a', 'b', 'c'])).toBe('a, b and c');
  });
});
