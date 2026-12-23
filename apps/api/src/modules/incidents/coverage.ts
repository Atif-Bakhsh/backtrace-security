import type { RepositoryEntity } from '../repositories/entities/repository.entity';
import type { Coverage, CoverageGapReason } from './dto/incident-search.response';

/** Says what a search could not see, so "no match" is never read as more than it is. */
export function describeCoverage(repositories: RepositoryEntity[]): Coverage {
  const searched = repositories.filter(({ indexedAt }) => indexedAt);
  const checkedAt = searched.flatMap((repository) => repository.checkedAt ?? []);
  return {
    repositoriesTotal: repositories.length,
    repositoriesSearched: searched.length,
    // The oldest one, so a single recent check cannot hide a stale repository.
    checkedAt: checkedAt.sort((a, b) => a.getTime() - b.getTime())[0]?.toISOString() ?? null,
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
  const reasons: CoverageGapReason[] = [];
  // A failed update keeps the history that was read before it.
  if (repository.status === 'failed') {
    reasons.push(repository.indexedAt ? 'update_failed' : 'failed');
  }
  if (repository.status !== 'failed' && !repository.indexedAt) reasons.push('not_indexed');

  if (repository.indexedAt && repository.lockfileCount === 0) reasons.push('no_lockfile');
  if (repository.historyTruncated) reasons.push('history_truncated');
  if (repository.latestSnapshotUnreadable) reasons.push('latest_snapshot_unreadable');
  if (repository.skippedSnapshotCount > 0) reasons.push('snapshots_skipped');
  return reasons;
}
