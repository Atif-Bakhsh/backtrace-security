import { describe, expect, it } from 'vitest';
import type { Exposure, IncidentSearchResult, Verdict } from '@/lib/api/types';
import { ar, en } from '@/lib/test-copy';
import { buildExposure, stripIsolates } from '@/lib/test-data';
import {
  describeDuration,
  describeOrigin,
  getNextSteps,
  describeVerdict,
  groupGaps,
} from './incident';

function buildResult(verdict: Verdict, matches: Exposure[], searched = 4): IncidentSearchResult {
  return {
    query: { packageName: 'debug', versionRange: '4.4.2' },
    verdict,
    coverage: { repositoriesTotal: 4, repositoriesSearched: searched, checkedAt: null, gaps: [] },
    matches,
  };
}

const sentence = (result: IncidentSearchResult) => describeVerdict(result, en);
const arabicSentence = (result: IncidentSearchResult) => stripIsolates(describeVerdict(result, ar));

describe('describeVerdict', () => {
  it('counts repositories, not matches', () => {
    const matches = [buildExposure(), buildExposure({ lockfilePath: 'web/package-lock.json' })];
    expect(sentence(buildResult('previously_exposed', matches))).toBe(
      'Yes. debug 4.4.2 reached 1 repository and is no longer present.',
    );
  });

  it('names only the repositories that still have it', () => {
    const matches = [
      buildExposure({
        status: 'present',
        removed: null,
        repository: { id: 'legacy', fullName: 'demo/legacy-reports', source: 'demo' },
      }),
      buildExposure(),
    ];
    expect(sentence(buildResult('exposed', matches))).toBe(
      'Yes, and it is still present in demo/legacy-reports.',
    );
  });

  it('does not report "no match" when nothing was searched', () => {
    expect(sentence(buildResult('no_match', []))).toBe('No match in the 4 repositories searched.');
    expect(sentence(buildResult('no_match', [], 0))).toBe(
      'No answer yet. No repository has been searched.',
    );
  });

  it('does not call an ordinary version an incident when no version was given', () => {
    const present = buildExposure({ status: 'present', removed: null });
    const result = {
      ...buildResult('exposed', [present]),
      query: { packageName: 'debug', versionRange: null },
    };
    expect(sentence(result)).toBe('Yes, a version of debug is present in demo/storefront.');
    expect(arabicSentence(result)).toBe('نعم، يوجد إصدار من debug في demo/storefront.');
  });

  it('answers in Arabic, with the right form for each count', () => {
    expect(arabicSentence(buildResult('previously_exposed', [buildExposure()]))).toBe(
      'نعم. وصلت الحزمة debug 4.4.2 إلى مستودع واحد ولم تعد موجودة.',
    );
    expect(arabicSentence(buildResult('no_match', [], 4))).toBe(
      'لا يوجد تطابق في المستودعات التي بُحث فيها، وعددها 4.',
    );
    expect(arabicSentence(buildResult('no_match', [], 2))).toBe(
      'لا يوجد تطابق في المستودعين اللذين بُحث فيهما.',
    );
  });
});

describe('groupGaps', () => {
  it('lists each repository once with all of its reasons', () => {
    const web = { repositoryId: 'web', fullName: 'acme/web' };
    const docs = { repositoryId: 'docs', fullName: 'acme/docs' };
    expect(
      groupGaps([
        { ...web, reason: 'failed' },
        { ...docs, reason: 'no_lockfile' },
        { ...web, reason: 'snapshots_skipped' },
      ]),
    ).toEqual([
      { ...web, reasons: ['failed', 'snapshots_skipped'] },
      { ...docs, reasons: ['no_lockfile'] },
    ]);
  });
});

describe('describeDuration', () => {
  it.each([
    [false, false, '1 day 19 hours'],
    [true, false, 'at least 1 day 19 hours'],
    [false, true, 'up to 1 day 19 hours'],
    [true, true, 'around 1 day 19 hours'],
  ])('with early arrival %s and early removal %s reads "%s"', (arrival, removal, expected) => {
    const exposure = buildExposure({
      introducedOnOrBefore: arrival,
      removedOnOrBefore: removal,
      exposedForSeconds: 43 * 3_600,
    });
    expect(describeDuration(exposure, en)).toBe(expected);
  });
});

describe('describeOrigin', () => {
  it('distinguishes direct, transitive and unrecorded dependencies', () => {
    expect(describeOrigin(buildExposure(), en)).toBe('eslint → debug');
    expect(describeOrigin(buildExposure({ isDirect: true }), en)).toBe('Direct dependency');
    expect(describeOrigin(buildExposure({ dependencyPath: null }), en)).toBe(
      'Transitive, path unknown',
    );
    expect(describeOrigin(buildExposure({ isDirect: null, dependencyPath: null }), en)).toBe(
      'Not recorded in this lockfile format',
    );
  });
});

describe('getNextSteps', () => {
  it('starts with the parent dependency while a transitive package is present', () => {
    const [first] = getNextSteps(buildExposure({ status: 'present', removed: null }), en);
    expect(first).toContain('Upgrade or remove eslint, which brought in debug 4.4.2');
  });

  it('starts with the exposure window once the package is gone', () => {
    const [first] = getNextSteps(buildExposure(), en);
    expect(first).toBe(
      'Check CI logs for installs between 8 Sep 2025, 15:41 UTC and 10 Sep 2025, 09:27 UTC.',
    );
  });

  it('gives the same steps in Arabic', () => {
    const [window] = getNextSteps(buildExposure(), ar);
    expect(window).toBe(
      'راجع سجلات CI بحثًا عن أي تثبيت جرى بين 8 سبتمبر 2025، 15:41 UTC و10 سبتمبر 2025، 09:27 UTC.',
    );
    const [upgrade] = getNextSteps(buildExposure({ status: 'present', removed: null }), ar);
    expect(stripIsolates(upgrade ?? '')).toBe(
      'حدّث الحزمة eslint أو أزلها، فهي التي أدخلت debug 4.4.2، ثم أودع ملف القفل الجديد.',
    );
  });
});
