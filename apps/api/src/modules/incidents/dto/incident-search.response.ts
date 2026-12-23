import type { CommitRef } from '../../history/commit-ref';
import type { RepositorySummary } from '../../repositories/dto/repository.response';

export type Verdict = 'exposed' | 'previously_exposed' | 'no_match';
export type CoverageGapReason =
  | 'not_indexed'
  | 'failed'
  | 'update_failed'
  | 'no_lockfile'
  | 'history_truncated'
  | 'latest_snapshot_unreadable'
  | 'snapshots_skipped';

export type CoverageGap = { repositoryId: string; fullName: string; reason: CoverageGapReason };

export type Coverage = {
  repositoriesTotal: number;
  repositoriesSearched: number;
  checkedAt: string | null;
  gaps: CoverageGap[];
};

export type ExposureResponse = {
  id: string;
  repository: RepositorySummary;
  lockfilePath: string;
  packageName: string;
  version: string;
  isDirect: boolean | null;
  isDevOnly: boolean;
  dependencyPath: string[] | null;
  introduced: CommitRef;
  introducedOnOrBefore: boolean;
  removed: CommitRef | null;
  removedOnOrBefore: boolean;
  status: 'present' | 'removed';
  exposedForSeconds: number;
};

export type IncidentSearchResponse = {
  query: { packageName: string; versionRange: string | null };
  verdict: Verdict;
  coverage: Coverage;
  matches: ExposureResponse[];
};
