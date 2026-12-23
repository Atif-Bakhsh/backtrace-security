import { describe, expect, it } from 'vitest';
import { formatDateTime, formatDuration, joinWords } from './format';
import { ar, en } from './test-copy';

const HOUR = 3_600;
const DAY = 24 * HOUR;

describe('formatDateTime', () => {
  it('always uses UTC', () => {
    expect(formatDateTime('2025-09-08T23:30:00-02:00', 'en')).toBe('9 Sep 2025, 01:30 UTC');
    expect(formatDateTime('2025-09-08T23:30:00-02:00', 'ar')).toBe('9 سبتمبر 2025، 01:30 UTC');
  });
});

describe('formatDuration', () => {
  it.each([
    [30, 'under a minute', 'أقل من دقيقة'],
    [60, '1 minute', 'دقيقة واحدة'],
    [6 * HOUR + 13 * 60, '6 hours 13 minutes', '6 ساعات و13 دقيقة'],
    [6 * HOUR, '6 hours', '6 ساعات'],
    [DAY + 17 * HOUR, '1 day 17 hours', 'يوم واحد و17 ساعة'],
    [45 * DAY, '45 days', '45 يومًا'],
    [200 * DAY, '6 months', '6 أشهر'],
    [365.25 * DAY, '1 year', 'سنة واحدة'],
    [365 * DAY, '11 months', '11 شهرًا'],
    [8.25 * 365.25 * DAY, '8 years 3 months', '8 سنوات و3 أشهر'],
    [2 * DAY + 2 * HOUR, '2 days 2 hours', 'يومان وساعتان'],
  ])('formats %d seconds as %s', (seconds, english, arabic) => {
    expect(formatDuration(seconds, en)).toBe(english);
    expect(formatDuration(seconds, ar)).toBe(arabic);
  });
});

describe('joinWords', () => {
  it('reads as a list', () => {
    expect(joinWords(['a'], 'en')).toBe('a');
    expect(joinWords(['a', 'b', 'c'], 'en')).toBe('a, b and c');
    expect(joinWords(['a', 'b', 'c'], 'ar')).toBe('a وb وc');
  });
});
