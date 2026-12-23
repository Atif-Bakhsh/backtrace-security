export type KnownAttack = {
  id: string;
  occurredOn: string;
  advisoryId: string;
  packages: { name: string; versions: string[] }[];
};

/**
 * Well-known attacks on npm, newest first. Every version is listed as malicious or sabotaged by
 * OSV. Large campaigns touched more packages than these; the daily scan covers the rest.
 */
export const KNOWN_ATTACKS: KnownAttack[] = [
  {
    id: 'axios-2026',
    occurredOn: '2026-03-31',
    advisoryId: 'MAL-2026-2307',
    packages: [
      { name: 'axios', versions: ['1.14.1', '0.30.4'] },
      { name: 'plain-crypto-js', versions: ['4.2.1'] },
    ],
  },
  {
    id: 'shai-hulud-2025',
    occurredOn: '2025-09-15',
    advisoryId: 'MAL-2025-47141',
    packages: [{ name: '@ctrl/tinycolor', versions: ['4.1.1', '4.1.2'] }],
  },
  {
    id: 'debug-chalk-2025',
    occurredOn: '2025-09-08',
    advisoryId: 'GHSA-4x49-vf9v-38px',
    packages: [
      { name: 'debug', versions: ['4.4.2'] },
      { name: 'chalk', versions: ['5.6.1'] },
      { name: 'ansi-styles', versions: ['6.2.2'] },
      { name: 'strip-ansi', versions: ['7.1.1'] },
      { name: 'ansi-regex', versions: ['6.2.1'] },
      { name: 'wrap-ansi', versions: ['9.0.1'] },
      { name: 'supports-color', versions: ['10.2.1'] },
      { name: 'color-convert', versions: ['3.1.1'] },
      { name: 'color-name', versions: ['2.0.1'] },
      { name: 'is-arrayish', versions: ['0.3.3'] },
      { name: 'slice-ansi', versions: ['7.1.1'] },
      { name: 'color', versions: ['5.0.1'] },
      { name: 'color-string', versions: ['2.1.1'] },
      { name: 'simple-swizzle', versions: ['0.2.3'] },
      { name: 'supports-hyperlinks', versions: ['4.1.1'] },
      { name: 'has-ansi', versions: ['6.0.1'] },
      { name: 'chalk-template', versions: ['1.1.1'] },
      { name: 'backslash', versions: ['0.2.1'] },
      { name: 'error-ex', versions: ['1.3.3'] },
    ],
  },
  {
    id: 'nx-2025',
    occurredOn: '2025-08-26',
    advisoryId: 'MAL-2025-41443',
    packages: [
      {
        name: 'nx',
        versions: [
          '20.9.0',
          '20.10.0',
          '20.11.0',
          '20.12.0',
          '21.5.0',
          '21.6.0',
          '21.7.0',
          '21.8.0',
        ],
      },
      { name: '@nx/devkit', versions: ['20.9.0', '21.5.0'] },
      { name: '@nx/js', versions: ['20.9.0', '21.5.0'] },
      { name: '@nx/workspace', versions: ['20.9.0', '21.5.0'] },
      { name: '@nx/node', versions: ['20.9.0', '21.5.0'] },
      { name: '@nx/eslint', versions: ['21.5.0'] },
      { name: '@nx/enterprise-cloud', versions: ['3.2.0'] },
    ],
  },
  {
    id: 'eslint-config-prettier-2025',
    occurredOn: '2025-07-18',
    advisoryId: 'GHSA-f29h-pxvx-f335',
    packages: [
      { name: 'eslint-config-prettier', versions: ['8.10.1', '9.1.1', '10.1.6', '10.1.7'] },
      { name: 'eslint-plugin-prettier', versions: ['4.2.2', '4.2.3'] },
      { name: 'synckit', versions: ['0.11.9'] },
      { name: '@pkgr/core', versions: ['0.2.8'] },
      { name: 'napi-postinstall', versions: ['0.3.1'] },
      { name: 'got-fetch', versions: ['5.1.11', '5.1.12'] },
    ],
  },
  {
    id: 'node-ipc-2022',
    occurredOn: '2022-03-07',
    advisoryId: 'GHSA-97m3-w2cp-4xx6',
    packages: [{ name: 'node-ipc', versions: ['10.1.1', '10.1.2'] }],
  },
  {
    id: 'colors-2022',
    occurredOn: '2022-01-08',
    advisoryId: 'GHSA-5rqg-jm4f-cqx7',
    packages: [{ name: 'colors', versions: ['1.4.1', '1.4.2', '1.4.44-liberty-2'] }],
  },
  {
    id: 'coa-rc-2021',
    occurredOn: '2021-11-04',
    advisoryId: 'GHSA-73qr-pfmq-6rp8',
    packages: [
      { name: 'coa', versions: ['2.0.3', '2.0.4', '2.1.1', '2.1.3', '3.0.1', '3.1.3'] },
      { name: 'rc', versions: ['1.2.9', '1.3.9', '2.3.9'] },
    ],
  },
  {
    id: 'ua-parser-js-2021',
    occurredOn: '2021-10-22',
    advisoryId: 'GHSA-pjwm-rvh2-c87w',
    packages: [{ name: 'ua-parser-js', versions: ['0.7.29', '0.8.0', '1.0.0'] }],
  },
  {
    id: 'flatmap-stream-2018',
    occurredOn: '2018-10-05',
    advisoryId: 'GHSA-9x64-5r7x-2q53',
    packages: [{ name: 'flatmap-stream', versions: ['0.1.1'] }],
  },
  {
    id: 'eslint-scope-2018',
    occurredOn: '2018-07-12',
    advisoryId: 'GHSA-hxxf-q3w9-4xgw',
    packages: [
      { name: 'eslint-scope', versions: ['3.7.2'] },
      { name: 'eslint-config-eslint', versions: ['5.0.2'] },
    ],
  },
];
