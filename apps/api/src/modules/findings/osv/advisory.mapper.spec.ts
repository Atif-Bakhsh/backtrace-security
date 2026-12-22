import { fixedVersionFor, toAdvisoryRecord, withoutDuplicates } from './advisory.mapper';
import type { OsvAdvisory, OsvEvent } from './osv.types';

const advisory = (overrides: Partial<OsvAdvisory>) =>
  toAdvisoryRecord({ id: 'GHSA-1', modified: '2025-01-01T00:00:00Z', ...overrides });

describe('toAdvisoryRecord', () => {
  it('uses the severity GitHub assigned', () => {
    expect(advisory({ database_specific: { severity: 'MODERATE' } }).severity).toBe('moderate');
    expect(advisory({ database_specific: { severity: 7 } }).severity).toBe('unknown');
    expect(advisory({}).severity).toBe('unknown');
  });

  it('treats malware as critical, whether named by id or alias', () => {
    expect(advisory({ id: 'MAL-2025-1' })).toMatchObject({ isMalware: true, severity: 'critical' });
    expect(advisory({ aliases: ['MAL-2025-1'] }).isMalware).toBe(true);
  });

  it('falls back to the first line of the details for a summary', () => {
    expect(advisory({ details: 'First line\nSecond line' }).summary).toBe('First line');
  });
});

describe('fixedVersionFor', () => {
  const affecting = (...ranges: OsvEvent[][]) =>
    advisory({
      affected: [
        {
          package: { ecosystem: 'npm', name: 'a' },
          ranges: ranges.map((events) => ({ type: 'SEMVER', events })),
        },
      ],
    });

  it('picks the fix for the release line in use', () => {
    const record = affecting(
      [{ introduced: '1.0.0' }, { fixed: '1.2.5' }],
      [{ introduced: '2.0.0' }, { fixed: '2.1.0' }],
    );
    expect(fixedVersionFor(record, 'a', '1.2.0')).toBe('1.2.5');
    expect(fixedVersionFor(record, 'a', '2.0.3')).toBe('2.1.0');
  });

  it('reads several stretches written in one range', () => {
    const record = affecting([
      { introduced: '0' },
      { fixed: '1.0.1' },
      { introduced: '2.0.0' },
      { fixed: '2.0.1' },
    ]);
    expect(fixedVersionFor(record, 'a', '2.0.0')).toBe('2.0.1');
    expect(fixedVersionFor(record, 'a', '0.5.0')).toBe('1.0.1');
    expect(fixedVersionFor(record, 'a', '1.5.0')).toBeNull();
  });

  it('returns null when there is no fix, or for another package', () => {
    expect(fixedVersionFor(affecting([{ introduced: '0' }]), 'a', '1.0.0')).toBeNull();
    expect(
      fixedVersionFor(affecting([{ introduced: '0' }, { fixed: '2.0.0' }]), 'b', '1.0.0'),
    ).toBeNull();
  });
});

describe('withoutDuplicates', () => {
  it('keeps the GHSA when a malware report describes the same incident', () => {
    const kept = withoutDuplicates([
      advisory({ id: 'MAL-1', aliases: ['GHSA-1'] }),
      advisory({ id: 'GHSA-1', aliases: ['MAL-1'] }),
      advisory({ id: 'GHSA-2' }),
    ]);
    expect(kept.map(({ id }) => id)).toEqual(['GHSA-1', 'GHSA-2']);
  });
});
