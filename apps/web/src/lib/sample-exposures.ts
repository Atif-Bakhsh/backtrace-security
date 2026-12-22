import type { CommitRef, Exposure } from '@/lib/api/types';

const update: CommitRef = {
  sha: '5d1c0f7a2be94c1f8a3d6e70b95c42d81f6a3e09',
  shortSha: '5d1c0f7',
  url: null,
  committedAt: '2025-09-08T14:05:00.000Z',
  authorName: 'Sample author',
  subject: 'Update lint tooling',
  pullRequest: null,
};

const fix: CommitRef = {
  ...update,
  sha: 'c84e2b61d07f4a9e95b3182f6cd70a4e13b9f528',
  shortSha: 'c84e2b6',
  committedAt: '2025-09-10T09:22:00.000Z',
  subject: 'Return debug to 4.4.1',
};

const debugStay: Exposure = {
  id: 'sample-debug',
  repository: { id: 'sample-storefront', fullName: 'demo/storefront', source: 'demo' },
  lockfilePath: 'package-lock.json',
  packageName: 'debug',
  version: '4.4.2',
  isDirect: false,
  isDevOnly: true,
  dependencyPath: ['eslint', 'debug'],
  introduced: update,
  introducedOnOrBefore: false,
  removed: fix,
  removedOnOrBefore: false,
  status: 'removed',
  exposedForSeconds: 155_820,
};

const chalkStay: Exposure = {
  ...debugStay,
  id: 'sample-chalk',
  repository: { id: 'sample-booking-api', fullName: 'demo/booking-api', source: 'demo' },
  packageName: 'chalk',
  version: '5.6.1',
  isDirect: true,
  isDevOnly: false,
  dependencyPath: ['chalk'],
  introduced: { ...update, committedAt: '2025-09-08T13:41:00.000Z', subject: 'Color CLI output' },
  removed: {
    ...fix,
    committedAt: '2025-09-08T19:58:00.000Z',
    subject: 'Revert "Color CLI output"',
  },
  exposedForSeconds: 22_620,
};

/** Keeps the landing page meaningful when the API is unreachable. */
export const SAMPLE_INCIDENT: Exposure[] = [chalkStay, debugStay];
export const SAMPLE_STAYS: Exposure[] = [debugStay];
