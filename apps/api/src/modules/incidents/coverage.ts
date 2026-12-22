import type { RepositoryEntity } from '../repositories/entities/repository.entity';
import type { CoverageGapReason, IncidentSearchResponse } from './dto/incident-search.response';

/** Says what a search could not see, so "no match" is never read as more than it is. */
export function describeCoverage(
  repositories: RepositoryEntity[],
): IncidentSearchResponse['coverage'] {
  return {
    repositoriesTotal: repositories.length,
    repositoriesSearched: repositories.filter(({ indexedAt }) => indexedAt).length,
    gaps: repositories.flatMap((repository) =>
      gapReasons(repository).map((reason) => ({
        repositoryId: repository.id,
        fullName: repository.fullName,
        reason,
      })),
    ),
  };
}

function gapReasons(repository: RepositoryEntity): CoverageGapReason[] {
  if (repository.status === 'failed') return ['failed'];
  if (!repository.indexedAt) return ['not_indexed'];
  if (repository.lockfileCount === 0) return ['no_lockfile'];

  const reasons: CoverageGapReason[] = [];
  if (repository.historyTruncated) reasons.push('history_truncated');
  if (repository.skippedSnapshotCount > 0) reasons.push('snapshots_skipped');
  return reasons;
}
