import { describe, expect, it } from 'vitest';
import type { Coverage, Exposure, Finding, KnownAttack, Verdict } from '@/lib/api/types';
import { ar, en } from '@/lib/test-copy';
import { buildExposure } from '@/lib/test-data';
import { attacksInRepository, groupByVersion, mostSevere, summarizeAttacks } from './overview';

const buildAttack = (verdict: Verdict, exposures: Exposure[] = []): KnownAttack => ({
  id: 'debug-chalk-2025',
  occurredOn: '2025-09-08',
  advisoryId: 'GHSA-4x49-vf9v-38px',
  advisoryUrl: 'https://osv.dev/vulnerability/GHSA-4x49-vf9v-38px',
  packages: [{ name: 'debug', versions: ['4.4.2'] }],
  verdict,
  exposures,
});

const buildCoverage = (overrides: Partial<Coverage> = {}): Coverage => ({
  repositoriesTotal: 5,
  repositoriesSearched: 5,
  checkedAt: null,
  gaps: [],
  ...overrides,
});

const legacy = { id: 'legacy', fullName: 'demo/legacy-reports', source: 'demo' } as const;

describe('summarizeAttacks', () => {
  it('leads with what is still present, even when more attacks came and went', () => {
    const items = [buildAttack('previously_exposed'), buildAttack('exposed')];
    const known = { items, coverage: buildCoverage() };
    expect(summarizeAttacks(known, en)).toEqual({
      verdict: 'exposed',
      headline: 'Compromised versions from a known attack are still in your lockfiles',
      note: 'All 5 repositories were searched. No gaps in the history are known. Only the attacks listed here were checked, so this is not proof of safety.',
    });
    expect(summarizeAttacks(known, ar).headline).toBe(
      'ما زالت إصدارات مخترقة من هجوم معروف واحد موجودة في ملفات القفل لديك',
    );
  });

  it('says when attacks reached the code before', () => {
    const items = [buildAttack('previously_exposed'), buildAttack('previously_exposed')];
    const known = { items, coverage: buildCoverage() };
    expect(summarizeAttacks(known, en).headline).toBe(
      'No known attack is in your lockfiles now, but 2 reached them before',
    );
    expect(summarizeAttacks(known, ar).headline).toBe(
      'لا أثر لأي هجوم معروف في ملفات القفل لديك الآن، لكن هجومين وصلا إليها من قبل',
    );
  });

  it('never calls an incomplete search safe', () => {
    const gap = { repositoryId: 'a', fullName: 'demo/a' };
    const coverage = buildCoverage({
      repositoriesSearched: 4,
      gaps: [
        { ...gap, reason: 'history_truncated' },
        { ...gap, reason: 'snapshots_skipped' },
      ],
    });
    const known = { items: [buildAttack('no_match'), buildAttack('no_match')], coverage };
    expect(summarizeAttacks(known, en)).toMatchObject({
      verdict: 'incomplete',
      headline: 'None of the 2 known attacks we check was found in your lockfile history',
      note: 'Searched 4 of 5 repositories. 1 repository has gaps in its history. Only the attacks listed here were checked, so this is not proof of safety.',
    });
    const complete = { ...known, coverage: buildCoverage() };
    expect(summarizeAttacks(complete, en).verdict).toBe('no_match');
    expect(summarizeAttacks(known, ar).note).toBe(
      'المستودعات التي شملها البحث: 4 من أصل 5. يوجد مستودع واحد في سجله فجوات. فُحصت الهجمات المذكورة هنا فقط، لذلك لا تُعد هذه النتيجة دليلًا على الأمان.',
    );
  });

  it('makes no claim before the first search', () => {
    const coverage = buildCoverage({ repositoriesSearched: 0 });
    const known = { items: [buildAttack('no_match')], coverage };
    expect(summarizeAttacks(known, en)).toMatchObject({
      verdict: 'not_searched',
      headline: 'No repository has been searched yet',
    });
    expect(summarizeAttacks(known, ar).headline).toBe('لم يشمل البحث أي مستودع حتى الآن');
  });
});

describe('groupByVersion', () => {
  it('lists a repository once, however many of its lockfiles had the version', () => {
    const matches = groupByVersion([
      buildExposure(),
      buildExposure({ lockfilePath: 'web/package-lock.json' }),
      buildExposure({ repository: legacy }),
      buildExposure({ packageName: 'chalk', version: '5.6.1' }),
    ]);
    expect(
      matches.map(({ packageName, repositories }) => [packageName, repositories.length]),
    ).toEqual([
      ['debug', 2],
      ['chalk', 1],
    ]);
  });

  it('knows which repositories still have the version', () => {
    const [match] = groupByVersion([
      buildExposure(),
      buildExposure({ repository: legacy }),
      buildExposure({ repository: legacy, status: 'present', removed: null }),
    ]);
    expect(match?.repositories.map(({ id, isPresent }) => [id, isPresent])).toEqual([
      ['storefront', false],
      ['legacy', true],
    ]);
  });
});

describe('attacksInRepository', () => {
  it('judges an attack by this repository alone', () => {
    const attack = buildAttack('exposed', [
      buildExposure(),
      buildExposure({ repository: legacy, status: 'present', removed: null }),
    ]);
    expect(attacksInRepository([attack], 'storefront')[0]?.verdict).toBe('previously_exposed');
    expect(attacksInRepository([attack], 'legacy')[0]?.verdict).toBe('exposed');
    expect(attacksInRepository([attack], 'other')).toEqual([]);
  });
});

describe('mostSevere', () => {
  const buildFinding = (id: string, overrides: Partial<Finding> = {}): Finding => ({
    id,
    status: 'open',
    repository: legacy,
    lockfilePath: 'package-lock.json',
    packageName: 'flatmap-stream',
    version: '0.1.1',
    fixedVersion: null,
    firstDetectedAt: '2026-12-22T00:00:00Z',
    lastDetectedAt: '2026-12-22T00:00:00Z',
    resolvedAt: null,
    advisory: {
      id,
      aliases: [],
      summary: '',
      severity: 'critical',
      isMalware: true,
      publishedAt: null,
      url: `https://osv.dev/vulnerability/${id}`,
    },
    ...overrides,
  });

  it('lists a version once per repository, keeping the order and the limit', () => {
    const findings = [
      buildFinding('first'),
      buildFinding('same-version'),
      buildFinding('other-repository', { repository: { ...legacy, id: 'other' } }),
      buildFinding('other-version', { version: '0.1.2' }),
    ];
    expect(mostSevere(findings, 2).map(({ id }) => id)).toEqual(['first', 'other-repository']);
  });
});
