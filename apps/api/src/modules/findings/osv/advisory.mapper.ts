import { compare, gt, lte, valid } from 'semver';
import type { AdvisoryEntity, Severity } from '../entities/advisory.entity';
import type { AffectedPackage, OsvAdvisory, OsvEvent } from './osv.types';

const MALWARE_ID = /^MAL-/;
const GITHUB_SEVERITIES: Record<string, Severity> = {
  LOW: 'low',
  MODERATE: 'moderate',
  HIGH: 'high',
  CRITICAL: 'critical',
};

export type AdvisoryRecord = Omit<AdvisoryEntity, 'url'>;

/** @param osvModified from the match, because OSV rounds it differently in each endpoint */
export function toAdvisoryRecord(advisory: OsvAdvisory, osvModified: string): AdvisoryRecord {
  const isMalware = [advisory.id, ...(advisory.aliases ?? [])].some((id) => MALWARE_ID.test(id));
  return {
    id: advisory.id,
    aliases: advisory.aliases ?? [],
    summary: advisory.summary ?? advisory.details?.split('\n')[0]?.slice(0, 200) ?? advisory.id,
    severity: severityOf(advisory, isMalware),
    isMalware,
    affected: affectedNpmPackages(advisory),
    publishedAt: advisory.published ? new Date(advisory.published) : null,
    osvModified,
  };
}

function severityOf(advisory: OsvAdvisory, isMalware: boolean): Severity {
  // Malware reports carry no score. Running an attacker's code is as bad as it gets.
  if (isMalware) return 'critical';
  const label = advisory.database_specific?.severity;
  return (typeof label === 'string' && GITHUB_SEVERITIES[label]) || 'unknown';
}

function affectedNpmPackages(advisory: OsvAdvisory): AffectedPackage[] {
  return (advisory.affected ?? []).flatMap(({ package: target, ranges = [] }) =>
    target?.ecosystem === 'npm' && target.name
      ? [
          {
            packageName: target.name,
            ranges: ranges.filter(({ type }) => type === 'SEMVER').map(({ events }) => events),
          },
        ]
      : [],
  );
}

/** The first release after `version` that the advisory lists as fixed. */
export function fixedVersionFor(
  { affected }: Pick<AdvisoryRecord, 'affected'>,
  packageName: string,
  version: string,
): string | null {
  const fixes = affected
    .filter((candidate) => candidate.packageName === packageName)
    .flatMap(({ ranges }) => ranges)
    .flatMap((events) => fixIn(events, version));
  return fixes.sort(compare)[0] ?? null;
}

function fixIn(events: OsvEvent[], version: string): string[] {
  const boundaries = events
    .flatMap(({ introduced, fixed }) => [
      { version: introduced === '0' ? '0.0.0-0' : introduced, isFix: false },
      { version: fixed, isFix: true },
    ])
    .filter(
      (boundary): boundary is { version: string; isFix: boolean } => !!valid(boundary.version),
    )
    .sort((a, b) => compare(a.version, b.version));

  // A version is affected when the closest boundary at or below it opens a vulnerable stretch.
  const closest = boundaries.filter((boundary) => lte(boundary.version, version)).at(-1);
  if (!closest || closest.isFix) return [];
  const fix = boundaries.find((boundary) => boundary.isFix && gt(boundary.version, version));
  return fix ? [fix.version] : [];
}

/**
 * The same incident is often published twice, as a GHSA and as a MAL report.
 * Keeps one advisory for each group linked by aliases, preferring the GHSA.
 */
export function withoutDuplicates(advisories: AdvisoryRecord[]): AdvisoryRecord[] {
  const kept: AdvisoryRecord[] = [];
  const preferred = [...advisories].sort(
    (a, b) => Number(isGhsa(b)) - Number(isGhsa(a)) || a.id.localeCompare(b.id),
  );
  for (const advisory of preferred) {
    const names = new Set([advisory.id, ...advisory.aliases]);
    const isDuplicate = kept.some(({ id, aliases }) => [id, ...aliases].some((n) => names.has(n)));
    if (!isDuplicate) kept.push(advisory);
  }
  return kept;
}

function isGhsa({ id }: AdvisoryRecord): boolean {
  return id.startsWith('GHSA-');
}
