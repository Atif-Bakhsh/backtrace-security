import type { CommitRef, Exposure } from '@/lib/api/types';

export function buildCommit(committedAt: string): CommitRef {
  return {
    sha: 'a'.repeat(40),
    shortSha: 'aaaaaaa',
    url: null,
    committedAt,
    authorName: 'Mara Lindqvist',
    subject: 'Update lint tooling',
    pullRequest: null,
  };
}

export function buildExposure(overrides: Partial<Exposure> = {}): Exposure {
  return {
    id: 'exposure',
    repository: { id: 'storefront', fullName: 'demo/storefront', source: 'demo' },
    lockfilePath: 'package-lock.json',
    packageName: 'debug',
    version: '4.4.2',
    isDirect: false,
    isDevOnly: true,
    dependencyPath: ['eslint', 'debug'],
    introduced: buildCommit('2025-09-08T15:41:00.000Z'),
    introducedOnOrBefore: false,
    removed: buildCommit('2025-09-10T09:27:00.000Z'),
    removedOnOrBefore: false,
    status: 'removed',
    exposedForSeconds: 150_360,
    ...overrides,
  };
}
