import { describe, expect, it } from 'vitest';
import type { PackageVersion } from '@/lib/api/types';
import { buildCommit } from '@/lib/test-data';
import { summarizeChange } from './changes';

const item = (packageName: string, version: string): PackageVersion => ({ packageName, version });

function buildChange(added: PackageVersion[], removed: PackageVersion[], unlisted = 0) {
  return {
    commit: buildCommit('2025-09-08T15:41:00.000Z'),
    addedCount: added.length + unlisted,
    removedCount: removed.length,
    added,
    removed,
  };
}

describe('summarizeChange', () => {
  it('turns a removed and added version into an update', () => {
    const change = buildChange(
      [item('debug', '4.4.2'), item('ms', '2.1.3')],
      [item('debug', '4.4.1'), item('chalk', '5.6.0')],
    );
    expect(summarizeChange(change)).toEqual({
      updated: [{ packageName: 'debug', from: '4.4.1', to: '4.4.2' }],
      added: [item('ms', '2.1.3')],
      removed: [item('chalk', '5.6.0')],
      unlistedCount: 0,
    });
  });

  it('does not guess when several versions of a package changed', () => {
    const change = buildChange([item('ms', '2.0.0'), item('ms', '2.1.3')], [item('ms', '1.0.0')]);
    expect(summarizeChange(change).updated).toEqual([]);
  });

  it('counts changes beyond the listed ones', () => {
    expect(summarizeChange(buildChange([item('ms', '2.1.3')], [], 30)).unlistedCount).toBe(30);
  });
});
