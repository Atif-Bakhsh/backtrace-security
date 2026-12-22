import { describe, expect, it } from 'vitest';
import { buildAlertsHref, getNextOrder, parseFindingsQuery } from './findings';

describe('parseFindingsQuery', () => {
  it('defaults to open findings, most severe first', () => {
    expect(parseFindingsQuery({})).toMatchObject({
      page: 1,
      status: 'open',
      orderBy: 'severity',
      order: 'desc',
    });
  });

  it('ignores values the API would reject', () => {
    const query = parseFindingsQuery({ status: 'maybe', severity: 'extreme', order: 'up' });
    expect(query).toMatchObject({ status: 'open', severity: undefined, order: 'desc' });
  });
});

describe('buildAlertsHref', () => {
  it('round-trips through the URL', () => {
    const query = parseFindingsQuery({ status: 'all', severity: 'high', page: '2' });
    const href = buildAlertsHref(query, { page: 2 });
    const params = Object.fromEntries(new URL(href, 'http://localhost').searchParams);
    expect(parseFindingsQuery(params)).toEqual(query);
  });

  it('returns to the first page when a filter changes', () => {
    const query = parseFindingsQuery({ page: '4' });
    expect(buildAlertsHref(query, { severity: 'low' })).toBe('/alerts?severity=low');
  });
});

describe('getNextOrder', () => {
  it('flips the active column and starts names from A', () => {
    const query = parseFindingsQuery({});
    expect(getNextOrder(query, 'severity')).toBe('asc');
    expect(getNextOrder(query, 'packageName')).toBe('asc');
    expect(getNextOrder(query, 'firstDetectedAt')).toBe('desc');
  });
});
