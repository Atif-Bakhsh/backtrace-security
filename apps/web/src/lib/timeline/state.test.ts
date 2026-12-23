import { describe, expect, it } from 'vitest';
import type { Exposure } from '@/lib/api/types';
import { ar, en } from '@/lib/test-copy';
import { buildExposure, stripIsolates } from '@/lib/test-data';
import { toStay } from './scale';
import { describeMoment, getStateAt } from './state';

const START = Date.UTC(2025, 8, 8, 15, 41);
const END = Date.UTC(2025, 8, 10, 9, 27);
const bookingApi = { id: 'booking-api', fullName: 'demo/booking-api', source: 'demo' } as const;

describe('getStateAt', () => {
  const stay = toStay(buildExposure());

  it('includes the introducing commit and excludes the removing one', () => {
    expect(getStateAt(stay, START - 1)).toBe('before');
    expect(getStateAt(stay, START)).toBe('present');
    expect(getStateAt(stay, END - 1)).toBe('present');
    expect(getStateAt(stay, END)).toBe('removed');
  });

  it('does not claim absence before truncated history begins', () => {
    const truncated = toStay(buildExposure({ introducedOnOrBefore: true }));
    expect(getStateAt(truncated, START - 1)).toBe('unread');
  });

  it('keeps an open stay present', () => {
    const open = toStay(buildExposure({ removed: null, status: 'present' }));
    expect(getStateAt(open, Date.UTC(2040, 0))).toBe('present');
  });
});

describe('describeMoment', () => {
  it('names the version and repository', () => {
    expect(describeMoment([buildExposure()], START, en)).toBe(
      'debug 4.4.2 was present in demo/storefront.',
    );
    expect(describeMoment([buildExposure()], END, en)).toBe(
      'debug 4.4.2 was not present in demo/storefront.',
    );
  });

  it('groups repositories that share a version', () => {
    const exposures = [buildExposure(), buildExposure({ repository: bookingApi })];
    expect(describeMoment(exposures, START, en)).toBe(
      'debug 4.4.2 was present in demo/storefront and demo/booking-api.',
    );
  });

  it('separates different versions', () => {
    const exposures = [
      buildExposure(),
      buildExposure({ version: '4.4.1', repository: bookingApi }),
    ];
    expect(describeMoment(exposures, START, en)).toBe(
      'debug 4.4.2 was present in demo/storefront; debug 4.4.1 was present in demo/booking-api.',
    );
    expect(describeMoment(exposures, END, en)).toBe(
      'none of these versions was present in any of these repositories.',
    );
  });

  it('says when a moment is outside the history that was read', () => {
    expect(describeMoment([buildExposure({ introducedOnOrBefore: true })], START - 1, en)).toBe(
      'this is before the earliest commit that was read.',
    );
  });

  it('reads as a sentence in Arabic', () => {
    const moment = (exposures: Exposure[], time: number) =>
      stripIsolates(describeMoment(exposures, time, ar));
    expect(moment([buildExposure()], START)).toBe(
      'كان الإصدار debug 4.4.2 موجودًا في demo/storefront.',
    );
    expect(moment([buildExposure()], END)).toBe(
      'لم يكن الإصدار debug 4.4.2 موجودًا في demo/storefront.',
    );
  });

  it('counts what it does not name', () => {
    const inRepositories = ['a', 'b', 'c', 'd', 'e'].map((name) =>
      buildExposure({ repository: { id: name, fullName: `acme/${name}`, source: 'demo' } }),
    );
    expect(describeMoment(inRepositories, START, en)).toBe(
      'debug 4.4.2 was present in acme/a, acme/b, acme/c and 2 more.',
    );
    expect(stripIsolates(describeMoment(inRepositories, START, ar))).toBe(
      'كان الإصدار debug 4.4.2 موجودًا في acme/a وacme/b وacme/c ومستودعين آخرين.',
    );

    const versions = ['1.0.0', '1.0.1', '1.0.2', '1.0.3'].map((version) =>
      buildExposure({ version }),
    );
    expect(describeMoment(versions, START, en)).toMatch(/; 1 more version was present\.$/);
  });
});
