import { describe, expect, it } from 'vitest';
import type { Repository } from '@/lib/api/types';
import { ar, en } from '@/lib/test-copy';
import { buildRepositoryHref, getHistoryGaps, parseRepositoryView } from './repository';

const repository: Repository = {
  id: 'storefront',
  source: 'demo',
  owner: 'demo',
  name: 'storefront',
  fullName: 'demo/storefront',
  url: null,
  defaultBranch: 'main',
  status: 'ready',
  failureCode: null,
  lockfileCount: 1,
  snapshotCount: 5,
  skippedSnapshotCount: 0,
  historyTruncated: false,
  openFindingCount: 0,
  indexedAt: '2026-01-01T00:00:00.000Z',
  checkedAt: '2026-01-01T00:00:00.000Z',
  lastScannedAt: null,
  latestSnapshotUnreadable: false,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('getHistoryGaps', () => {
  it('finds none in a complete history', () => {
    expect(getHistoryGaps(repository, en)).toEqual([]);
  });

  it('counts skipped lockfile versions in both languages', () => {
    const skipped = { ...repository, skippedSnapshotCount: 2 };
    expect(getHistoryGaps(skipped, en)).toEqual([
      '2 lockfile versions could not be read and were skipped.',
    ]);
    expect(getHistoryGaps(skipped, ar)).toEqual([
      'تعذّرت قراءة نسختين من ملفات القفل فجرى تخطيهما.',
    ]);
  });

  it('reports every gap, with the failure first', () => {
    const failed: Repository = {
      ...repository,
      status: 'failed',
      failureCode: 'GIT_TIMEOUT',
      historyTruncated: true,
    };
    expect(getHistoryGaps(failed, en)).toEqual([
      'Reading the history took too long and was stopped.',
      'Only the newest commits were read. The earliest dates read "on or before".',
    ]);
  });
});

describe('repository links', () => {
  it('leave out the defaults', () => {
    expect(buildRepositoryHref('a')).toBe('/repositories/a');
    expect(buildRepositoryHref('a', { view: 'changes', page: 2 })).toBe('/repositories/a?page=2');
  });

  it('keep the view and the search while paging', () => {
    expect(buildRepositoryHref('a', { view: 'packages', search: '@babel/', page: 3 })).toBe(
      '/repositories/a?view=packages&search=%40babel%2F&page=3',
    );
  });

  it('fall back to changes for an unknown view', () => {
    expect(parseRepositoryView('graph')).toBe('changes');
    expect(parseRepositoryView('packages')).toBe('packages');
  });
});
