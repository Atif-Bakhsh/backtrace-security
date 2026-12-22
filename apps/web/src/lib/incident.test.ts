import { describe, expect, it } from 'vitest';
import type { Exposure, IncidentSearchResult, Verdict } from '@/lib/api/types';
import { buildExposure } from '@/lib/test-data';
import {
  describeDuration,
  describeOrigin,
  getNextSteps,
  getVerdictText,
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

const sentence = (result: IncidentSearchResult) => {
  const { answer, rest } = getVerdictText(result);
  return `${answer} ${rest}`;
};

describe('getVerdictText', () => {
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
    expect(describeDuration(exposure)).toBe(expected);
  });
});

describe('describeOrigin', () => {
  it('distinguishes direct, transitive and unrecorded dependencies', () => {
    expect(describeOrigin(buildExposure())).toBe('eslint → debug');
    expect(describeOrigin(buildExposure({ isDirect: true }))).toBe('Direct dependency');
    expect(describeOrigin(buildExposure({ dependencyPath: null }))).toBe(
      'Transitive, path unknown',
    );
    expect(describeOrigin(buildExposure({ isDirect: null, dependencyPath: null }))).toBe(
      'Not recorded in this lockfile format',
    );
  });
});

describe('getNextSteps', () => {
  it('starts with the parent dependency while a transitive package is present', () => {
    const [first] = getNextSteps(buildExposure({ status: 'present', removed: null }));
    expect(first).toContain('Upgrade or remove eslint, which brought in debug 4.4.2');
  });

  it('starts with the exposure window once the package is gone', () => {
    const [first] = getNextSteps(buildExposure());
    expect(first).toBe(
      'Check CI logs for installs between 8 Sep 2025, 15:41 UTC and 10 Sep 2025, 09:27 UTC.',
    );
  });
});
