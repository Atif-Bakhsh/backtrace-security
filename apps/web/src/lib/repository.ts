import type { Repository, RepositoryStatus } from '@/lib/api/types';
import { pluralize } from '@/lib/format';

export const REPOSITORY_STATUS_LABELS: Record<RepositoryStatus, string> = {
  queued: 'Queued',
  indexing: 'Indexing',
  ready: 'Ready',
  failed: 'Failed',
};

const FAILURE_REASONS: Record<NonNullable<Repository['failureCode']>, string> = {
  REPOSITORY_NOT_ACCESSIBLE:
    'GitHub could not serve this repository. It may be private, renamed or deleted.',
  GIT_TIMEOUT: 'Reading the history took too long and was stopped.',
  INDEXING_FAILED: 'The history could not be read.',
};

export function isInProgress({ status }: Repository): boolean {
  return status === 'queued' || status === 'indexing';
}

/** Everything that makes an answer about this repository incomplete. */
export function getHistoryGaps(repository: Repository): string[] {
  const gaps: string[] = [];
  if (repository.failureCode) gaps.push(FAILURE_REASONS[repository.failureCode]);
  if (isInProgress(repository))
    gaps.push('Indexing has not finished, so searches skip this repository.');
  if (repository.status === 'ready' && repository.lockfileCount === 0) {
    gaps.push(
      'There is no package-lock.json on the default branch now, so what it uses today is not known.',
    );
  }
  if (repository.historyTruncated) {
    gaps.push('Only the newest commits were read. The earliest dates read "on or before".');
  }
  if (repository.skippedSnapshotCount > 0) {
    const skipped = pluralize(repository.skippedSnapshotCount, 'lockfile version');
    gaps.push(
      `${skipped} could not be read and ${repository.skippedSnapshotCount === 1 ? 'was' : 'were'} skipped.`,
    );
  }
  return gaps;
}
