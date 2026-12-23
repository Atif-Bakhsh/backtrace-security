import { describe, expect, it } from 'vitest';
import { buildSearchHref, isPastEnd, parseIncidentQuery, parsePage } from './query';

describe('parseIncidentQuery', () => {
  it.each([
    ['debug', '4.4.2', 'debug', '4.4.2'],
    ['debug@4.4.2', '', 'debug', '4.4.2'],
    ['debug 4.4.2', '', 'debug', '4.4.2'],
    ['@scope/name', '', '@scope/name', ''],
    ['@scope/name@>=1 <2', '', '@scope/name', '>=1 <2'],
  ])('reads "%s" and "%s"', (packageInput, versionInput, packageName, version) => {
    expect(parseIncidentQuery(packageInput, versionInput)).toEqual({ packageName, version });
  });
});

describe('buildSearchHref', () => {
  it('escapes ranges and scopes', () => {
    expect(buildSearchHref({ packageName: '@scope/name', version: '>=1 <2' })).toBe(
      '/search?package=%40scope%2Fname&version=%3E%3D1+%3C2',
    );
  });
});

describe('parsePage', () => {
  it('falls back to the first page', () => {
    expect(parsePage('3')).toBe(3);
    expect([undefined, '0', '-1', '1.5', 'x'].map(parsePage)).toEqual([1, 1, 1, 1, 1]);
  });

  it('stops at the last page the API accepts', () => {
    expect(parsePage('20000')).toBe(10_000);
  });
});

describe('isPastEnd', () => {
  it('is only true when there is an earlier page to show', () => {
    const meta = { limit: 20, total: 40, totalPages: 2 };
    expect([1, 2, 3].map((page) => isPastEnd({ ...meta, page }))).toEqual([false, false, true]);
    expect(isPastEnd({ page: 5, limit: 20, total: 0, totalPages: 0 })).toBe(false);
  });
});
