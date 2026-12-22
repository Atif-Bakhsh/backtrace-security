import { describe, expect, it } from 'vitest';
import { buildExposure } from '@/lib/test-data';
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
    expect(describeMoment([buildExposure()], START)).toBe(
      'debug 4.4.2 was present in demo/storefront.',
    );
    expect(describeMoment([buildExposure()], END)).toBe(
      'debug 4.4.2 was not present in demo/storefront.',
    );
  });

  it('groups repositories that share a version', () => {
    const exposures = [buildExposure(), buildExposure({ repository: bookingApi })];
    expect(describeMoment(exposures, START)).toBe(
      'debug 4.4.2 was present in demo/storefront and demo/booking-api.',
    );
  });

  it('separates different versions', () => {
    const exposures = [
      buildExposure(),
      buildExposure({ version: '4.4.1', repository: bookingApi }),
    ];
    expect(describeMoment(exposures, START)).toBe(
      'debug 4.4.2 was present in demo/storefront; debug 4.4.1 was present in demo/booking-api.',
    );
    expect(describeMoment(exposures, END)).toBe(
      'none of these versions was present in any of these repositories.',
    );
  });

  it('says when a moment is outside the history that was read', () => {
    expect(describeMoment([buildExposure({ introducedOnOrBefore: true })], START - 1)).toBe(
      'this is before the earliest commit that was read.',
    );
  });
});
