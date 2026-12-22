import { toCommitRef } from '../history/commit-ref';
import type { PackageExposureEntity } from '../history/entities/package-exposure.entity';
import { toRepositorySummary } from '../repositories/dto/repository.response';
import type { ExposureResponse, Verdict } from './dto/incident-search.response';

/** Present first, then most recently introduced. */
export function toExposureResponses(exposures: PackageExposureEntity[]): ExposureResponse[] {
  const now = new Date();
  return exposures.map((exposure) => toExposureResponse(exposure, now)).sort(byUrgency);
}

function toExposureResponse(exposure: PackageExposureEntity, now: Date): ExposureResponse {
  const { lockfile, introducedCommit, removedCommit } = exposure;
  const { repository } = lockfile;
  const endedAt = removedCommit?.committedAt ?? now;
  // Commit dates are set by the author's computer and can run backwards.
  const elapsedMs = Math.max(0, endedAt.getTime() - introducedCommit.committedAt.getTime());

  return {
    id: exposure.id,
    repository: toRepositorySummary(repository),
    lockfilePath: lockfile.path,
    packageName: exposure.packageName,
    version: exposure.version,
    isDirect: exposure.isDirect,
    isDevOnly: exposure.isDevOnly,
    dependencyPath: exposure.dependencyPath,
    introduced: toCommitRef(repository, introducedCommit),
    introducedOnOrBefore: exposure.introducedOnOrBefore,
    removed: removedCommit && toCommitRef(repository, removedCommit),
    removedOnOrBefore: exposure.removedOnOrBefore,
    status: removedCommit ? 'removed' : 'present',
    exposedForSeconds: Math.round(elapsedMs / 1000),
  };
}

function byUrgency(a: ExposureResponse, b: ExposureResponse): number {
  return (
    Number(b.status === 'present') - Number(a.status === 'present') ||
    b.introduced.committedAt.localeCompare(a.introduced.committedAt) ||
    a.id.localeCompare(b.id)
  );
}

export function verdictFor(matches: ExposureResponse[]): Verdict {
  if (matches.length === 0) return 'no_match';
  return matches.some(({ status }) => status === 'present') ? 'exposed' : 'previously_exposed';
}
