import { lockfileV1, lockfileV3, type DemoPackage } from './demo-lockfile';

export type DemoCommit = { at: string; author: string; subject: string; lockfile: string };
export type DemoStory = { name: string; commits: DemoCommit[] };

/**
 * Invented teams, real incidents. The compromised versions and their dates are public record:
 *
 * - debug 4.4.2 and chalk 5.6.1: maintainer account phished, 8 September 2025 (GHSA-4x49-vf9v-38px)
 * - ua-parser-js 0.7.29: maintainer account hijacked, 22 October 2021 (GHSA-pjwm-rvh2-c87w)
 * - flatmap-stream 0.1.1: malicious dependency of event-stream, late 2018 (GHSA-mh6f-8j2x-4483)
 *
 * Only their names and versions are written to a lockfile. Nothing is downloaded or installed.
 */
export const DEMO_STORIES: DemoStory[] = [
  {
    name: 'storefront',
    commits: [
      storefront('2025-06-02T08:14:00Z', 'Lina Haddad', 'Start the new storefront (#1)', {
        eslint: '9.28.0',
        debug: '4.4.1',
      }),
      storefront('2025-07-15T11:40:00Z', 'Omar Saleh', 'Bump axios from 1.9.0 to 1.10.0 (#48)', {
        eslint: '9.28.0',
        debug: '4.4.1',
        axios: '1.10.0',
      }),
      storefront('2025-09-08T14:05:00Z', 'Omar Saleh', 'Bump eslint from 9.28.0 to 9.35.0 (#112)', {
        eslint: '9.35.0',
        debug: '4.4.2',
        axios: '1.10.0',
      }),
      storefront('2025-09-10T09:22:00Z', 'Lina Haddad', 'Pin debug to 4.4.1 (#115)', {
        eslint: '9.35.0',
        debug: '4.4.1',
        axios: '1.10.0',
      }),
      storefront('2025-09-22T07:50:00Z', 'Lina Haddad', 'Unpin debug, now fixed upstream (#121)', {
        eslint: '9.35.0',
        debug: '4.4.3',
        axios: '1.12.2',
      }),
    ],
  },
  {
    name: 'booking-api',
    commits: [
      bookingApi('2024-11-18T09:00:00Z', 'Maya Chen', 'Set up the booking API (#1)', {
        express: '4.21.1',
        chalk: '5.3.0',
      }),
      bookingApi('2025-03-04T13:25:00Z', 'Daniel Reyes', 'Bump express to 4.21.2 (#37)', {
        express: '4.21.2',
        chalk: '5.3.0',
      }),
      bookingApi('2025-09-08T13:41:00Z', 'Daniel Reyes', 'Weekly dependency updates (#93)', {
        express: '4.21.2',
        chalk: '5.6.1',
      }),
      bookingApi(
        '2025-09-08T19:58:00Z',
        'Maya Chen',
        'Revert "Weekly dependency updates (#93)" (#94)',
        { express: '4.21.2', chalk: '5.3.0' },
      ),
      bookingApi('2025-10-01T10:12:00Z', 'Maya Chen', 'Bump chalk to 5.6.2 (#101)', {
        express: '4.21.2',
        chalk: '5.6.2',
      }),
    ],
  },
  {
    name: 'admin-portal',
    commits: [
      adminPortal('2021-04-12T08:30:00Z', 'Noura Aziz', 'Create the admin portal (#1)', '0.7.28'),
      adminPortal('2021-10-22T14:10:00Z', 'Noura Aziz', 'Refresh lockfile (#66)', '0.7.29'),
      adminPortal(
        '2021-10-25T07:35:00Z',
        'Omar Saleh',
        'Bump ua-parser-js to 0.7.30 (#67)',
        '0.7.30',
      ),
      adminPortal(
        '2023-02-14T12:00:00Z',
        'Omar Saleh',
        'Bump ua-parser-js to 0.7.33 (#140)',
        '0.7.33',
      ),
    ],
  },
  {
    name: 'legacy-reports',
    commits: [
      legacyReports('2018-03-06T10:00:00Z', 'Import the monthly reports', [
        { name: 'event-stream', version: '3.3.4' },
      ]),
      legacyReports('2018-10-16T15:45:00Z', 'Merge pull request #12 from demo/update-build', [
        { name: 'event-stream', version: '3.3.6', requires: ['flatmap-stream'] },
        { name: 'flatmap-stream', version: '0.1.1' },
      ]),
    ],
  },
];

function storefront(
  at: string,
  author: string,
  subject: string,
  versions: { eslint: string; debug: string; axios?: string },
): DemoCommit {
  return commit(at, author, subject, 'storefront', [
    { name: 'react', version: '19.1.0', direct: true },
    { name: 'axios', version: versions.axios ?? '1.9.0', direct: true, requires: ['form-data'] },
    { name: 'form-data', version: '4.0.4' },
    { name: 'eslint', version: versions.eslint, direct: true, dev: true, requires: ['debug'] },
    { name: 'debug', version: versions.debug, dev: true, requires: ['ms'] },
    { name: 'ms', version: '2.1.3', dev: true },
  ]);
}

function bookingApi(
  at: string,
  author: string,
  subject: string,
  versions: { express: string; chalk: string },
): DemoCommit {
  return commit(at, author, subject, 'booking-api', [
    { name: 'express', version: versions.express, direct: true, requires: ['debug', 'qs'] },
    { name: 'debug', version: '2.6.9', requires: ['ms'] },
    { name: 'ms', version: '2.0.0' },
    { name: 'qs', version: '6.13.0' },
    { name: 'chalk', version: versions.chalk, direct: true },
    { name: 'lodash', version: '4.17.20', direct: true },
  ]);
}

function adminPortal(at: string, author: string, subject: string, uaParser: string): DemoCommit {
  return commit(at, author, subject, 'admin-portal', [
    { name: 'react', version: '17.0.2', direct: true },
    { name: 'ua-parser-js', version: uaParser, direct: true },
    { name: 'moment', version: '2.29.1', direct: true },
  ]);
}

function legacyReports(at: string, subject: string, buildTools: DemoPackage[]): DemoCommit {
  const packages: DemoPackage[] = [
    { name: 'npm-run-all', version: '4.1.3', requires: ['ps-tree'] },
    { name: 'ps-tree', version: '1.1.0', requires: ['event-stream'] },
    ...buildTools,
    { name: 'minimist', version: '1.2.0' },
  ];
  return {
    at,
    author: 'Daniel Reyes',
    subject,
    lockfile: lockfileV1(
      'legacy-reports',
      packages.map((entry) => ({ ...entry, dev: true })),
    ),
  };
}

function commit(
  at: string,
  author: string,
  subject: string,
  name: string,
  packages: DemoPackage[],
): DemoCommit {
  return { at, author, subject, lockfile: lockfileV3(name, packages) };
}
