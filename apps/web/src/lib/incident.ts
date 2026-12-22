import type {
  CoverageGap,
  CoverageGapReason,
  Exposure,
  IncidentSearchResult,
} from '@/lib/api/types';
import { formatDateTime, formatDuration, joinWords, pluralize } from '@/lib/format';

const MAX_NAMED_REPOSITORIES = 3;

export type VerdictText = { answer: string; rest: string };

function uniqueRepositories(exposures: Exposure[]): string[] {
  return [...new Set(exposures.map(({ repository }) => repository.fullName))];
}

export function describeQuery({
  packageName,
  versionRange,
}: IncidentSearchResult['query']): string {
  return versionRange ? `${packageName} ${versionRange}` : `${packageName} (any version)`;
}

export function getVerdictText({
  query,
  verdict,
  coverage,
  matches,
}: IncidentSearchResult): VerdictText {
  if (verdict === 'no_match') {
    const searched = coverage.repositoriesSearched;
    if (searched === 0) {
      return { answer: 'No answer yet.', rest: 'No repository has been searched.' };
    }
    return {
      answer: 'No match',
      rest: `in the ${pluralize(searched, 'repository', 'repositories')} searched.`,
    };
  }

  if (verdict === 'exposed') {
    const present = uniqueRepositories(matches.filter(({ status }) => status === 'present'));
    const place =
      present.length <= MAX_NAMED_REPOSITORIES
        ? joinWords(present)
        : `${present.length} repositories`;
    return { answer: 'Yes,', rest: `and it is still present in ${place}.` };
  }

  const reached = pluralize(uniqueRepositories(matches).length, 'repository', 'repositories');
  return {
    answer: 'Yes.',
    rest: `${describeQuery(query)} reached ${reached} and is no longer present.`,
  };
}

export const GAP_REASONS: Record<CoverageGapReason, string> = {
  not_indexed: 'Not indexed yet, so it was not searched.',
  failed: 'Indexing failed, so it was not searched.',
  no_lockfile:
    'No package-lock.json on the default branch now, so what it uses today is not known.',
  history_truncated: 'Only the newest commits were read. Older history was not searched.',
  snapshots_skipped: 'Some lockfile versions were skipped, so a match could be missing.',
  latest_snapshot_unreadable:
    'The newest lockfile could not be read. "Present" means present in the last version that could.',
};

export type RepositoryGaps = Omit<CoverageGap, 'reason'> & { reasons: CoverageGapReason[] };

export function groupGaps(gaps: CoverageGap[]): RepositoryGaps[] {
  const groups = new Map<string, RepositoryGaps>();
  for (const { reason, ...repository } of gaps) {
    const group = groups.get(repository.repositoryId) ?? { ...repository, reasons: [] };
    group.reasons.push(reason);
    groups.set(repository.repositoryId, group);
  }
  return [...groups.values()];
}

/** An arrival that may be earlier makes a stay longer; a removal that may be earlier, shorter. */
export function describeDuration(exposure: Exposure): string {
  const { introducedOnOrBefore, removedOnOrBefore, exposedForSeconds } = exposure;
  const duration = formatDuration(exposedForSeconds);
  if (introducedOnOrBefore && removedOnOrBefore) return `around ${duration}`;
  if (introducedOnOrBefore) return `at least ${duration}`;
  if (removedOnOrBefore) return `up to ${duration}`;
  return duration;
}

/** The API records how a package came in when it was introduced, not how it is used now. */
export function describeOrigin({ isDirect, dependencyPath }: Exposure): string {
  if (isDirect) return 'Direct dependency';
  if (dependencyPath && dependencyPath.length > 1) return dependencyPath.join(' → ');
  if (isDirect === false) return 'Transitive, path unknown';
  return 'Not recorded in this lockfile format';
}

export function getNextSteps(exposure: Exposure): string[] {
  const { packageName, version, introduced, removed, dependencyPath, isDirect } = exposure;
  const since = formatDateTime(introduced.committedAt);

  if (removed) {
    return [
      `Check CI logs for installs between ${since} and ${formatDateTime(removed.committedAt)}.`,
      'If an install ran in that window, rotate the credentials its environment could read: npm, cloud and CI tokens, SSH keys.',
      'Rebuild container images and clear dependency caches created in that window.',
    ];
  }

  const parent = isDirect ? undefined : dependencyPath?.at(-2);
  return [
    parent
      ? `Upgrade or remove ${parent}, which brought in ${packageName} ${version}, then commit the new lockfile.`
      : `Upgrade or remove ${packageName} ${version}, then commit the new lockfile.`,
    'Rotate the credentials that install environments could read: npm, cloud and CI tokens, SSH keys.',
    `Check CI logs for installs since ${since}.`,
  ];
}
