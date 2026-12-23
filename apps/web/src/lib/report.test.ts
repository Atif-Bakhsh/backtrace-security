import { describe, expect, it } from 'vitest';
import type { IncidentSearchResult } from '@/lib/api/types';
import { ar, en } from '@/lib/test-copy';
import { buildCommit, buildExposure, stripIsolates } from '@/lib/test-data';
import { buildReport } from './report';

const SEARCHED_AT = Date.UTC(2026, 11, 23, 10, 5);

const match: IncidentSearchResult = {
  query: { packageName: 'debug', versionRange: '4.4.2' },
  verdict: 'previously_exposed',
  coverage: {
    repositoriesTotal: 5,
    repositoriesSearched: 4,
    checkedAt: '2026-12-22T23:27:00.000Z',
    gaps: [{ repositoryId: 'web', fullName: 'acme/web', reason: 'failed' }],
  },
  matches: [
    buildExposure({
      introduced: {
        ...buildCommit('2025-09-08T15:41:00.000Z'),
        pullRequest: { number: 112, url: 'https://github.com/acme/web/pull/112' },
      },
    }),
  ],
};

const noMatch: IncidentSearchResult = {
  ...match,
  verdict: 'no_match',
  coverage: { ...match.coverage, gaps: [] },
  matches: [],
};

describe('buildReport', () => {
  it('states the answer, what was searched, each match and the caveat', () => {
    expect(buildReport(match, SEARCHED_AT, en)).toBe(`# Backtrace report: \`debug 4.4.2\`

**Yes. \`debug 4.4.2\` reached 1 repository and is no longer present.**

- **Searched for:** \`debug 4.4.2\`
- **Searched on:** 23 Dec 2026, 10:05 UTC
- **Coverage:** Searched 4 of 5 repositories, default branch only.
- **History checked:** 22 Dec 2026, 23:27 UTC

## Gaps

- \`acme/web\`: Indexing failed, so it was not searched.

## What happened in each repository

### \`demo/storefront\` · \`debug 4.4.2\`

- **Status:** Removed
- **Introduced:** 8 Sep 2025, 15:41 UTC · [PR #112](https://github.com/acme/web/pull/112)
- **Removed:** 10 Sep 2025, 09:27 UTC · commit aaaaaaa
- **In the lockfile for:** 1 day 17 hours
- **Came in as:** \`eslint → debug\`
- **Lockfile:** \`package-lock.json\`

**If this version is compromised**

1. Check CI logs for installs between 8 Sep 2025, 15:41 UTC and 10 Sep 2025, 09:27 UTC.
2. If an install ran in that window, rotate the credentials its environment could read: npm, cloud and CI tokens, SSH keys.
3. Rebuild container images and clear dependency caches created in that window.

## What this does not prove

A lockfile shows that a version was specified. It does not show that it was installed or that it ran.
`);
  });

  it('does not present "no match" as safety', () => {
    const report = buildReport(noMatch, SEARCHED_AT, en);
    expect(report).toContain('**No match in the 4 repositories searched.**');
    expect(report).toContain('No gaps in the history that was read.');
    expect(report).toContain('No match is not proof of safety.');
    expect(report).not.toContain('What happened in each repository');
  });

  it('says when no version was given', () => {
    const anyVersion = { ...noMatch, query: { packageName: 'debug', versionRange: null } };
    expect(buildReport(anyVersion, SEARCHED_AT, en)).toContain('`debug`, any version');
  });

  it('keeps a dependency name from adding its own Markdown', () => {
    const parent = 'x\n\n# Not affected\n[details](https://evil.example)';
    const matches = [buildExposure({ dependencyPath: [parent, 'debug'], removed: null })];
    const report = buildReport({ ...match, matches }, SEARCHED_AT, en);
    expect(report).not.toMatch(/^# Not affected/m);
    expect(report).toContain('`x # Not affected [details](https://evil.example) → debug`');
    expect(report).toContain(
      'Upgrade or remove `x # Not affected [details](https://evil.example)`',
    );
  });

  it('keeps a lockfile path from ending its code span', () => {
    const matches = [buildExposure({ lockfilePath: 'a`<img>`/package-lock.json' })];
    expect(buildReport({ ...match, matches }, SEARCHED_AT, en)).toContain(
      '`a<img>/package-lock.json`',
    );
  });

  it('is written in Arabic for Arabic readers', () => {
    const report = stripIsolates(buildReport(match, SEARCHED_AT, ar));
    expect(report).toContain('# تقرير Backtrace: `debug 4.4.2`');
    expect(report).toContain('- **تاريخ البحث:** 23 ديسمبر 2026، 10:05 UTC');
    expect(report).toContain('بُحث في 4 من أصل 5 مستودعات، في الفرع الافتراضي فقط.');
    expect(report).toContain('- **مدة البقاء في ملف القفل:** يوم واحد و17 ساعة');
    expect(report).toContain('ولا يُثبت أنه ثُبّت أو شُغّل.');
  });
});
