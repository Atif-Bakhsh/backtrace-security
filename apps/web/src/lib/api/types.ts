import type { Messages } from '@/i18n/messages';

export type Page<T> = {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type RepositoryStatus = 'queued' | 'indexing' | 'ready' | 'failed';
export type RepositorySource = 'github' | 'demo';

export type Repository = {
  id: string;
  source: RepositorySource;
  owner: string;
  name: string;
  fullName: string;
  url: string | null;
  defaultBranch: string | null;
  status: RepositoryStatus;
  failureCode: 'REPOSITORY_NOT_ACCESSIBLE' | 'GIT_TIMEOUT' | 'INDEXING_FAILED' | null;
  lockfileCount: number;
  snapshotCount: number;
  skippedSnapshotCount: number;
  historyTruncated: boolean;
  openFindingCount: number;
  indexedAt: string | null;
  checkedAt: string | null;
  lastScannedAt: string | null;
  latestSnapshotUnreadable: boolean;
  createdAt: string;
};

export type RepositoryRef = Pick<Repository, 'id' | 'fullName' | 'source'>;

export type CommitRef = {
  sha: string;
  shortSha: string;
  url: string | null;
  committedAt: string;
  authorName: string;
  subject: string;
  pullRequest: { number: number; url: string | null } | null;
};

export type PackageVersion = { packageName: string; version: string };

export type DependencyChange = {
  commit: CommitRef;
  addedCount: number;
  removedCount: number;
  added: PackageVersion[];
  removed: PackageVersion[];
};

export type Verdict = 'exposed' | 'previously_exposed' | 'no_match';

export type CoverageGapReason =
  | 'not_indexed'
  | 'failed'
  | 'update_failed'
  | 'no_lockfile'
  | 'history_truncated'
  | 'snapshots_skipped'
  | 'latest_snapshot_unreadable';

export type CoverageGap = { repositoryId: string; fullName: string; reason: CoverageGapReason };

export type Coverage = {
  repositoriesTotal: number;
  repositoriesSearched: number;
  checkedAt: string | null;
  gaps: CoverageGap[];
};

export type Exposure = {
  id: string;
  repository: RepositoryRef;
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

export type IncidentSearchResult = {
  query: { packageName: string; versionRange: string | null };
  verdict: Verdict;
  coverage: Coverage;
  matches: Exposure[];
};

export type Severity = 'critical' | 'high' | 'moderate' | 'low' | 'unknown';
export type FindingStatus = 'open' | 'resolved';

export type Finding = {
  id: string;
  status: FindingStatus;
  repository: RepositoryRef;
  lockfilePath: string;
  packageName: string;
  version: string;
  fixedVersion: string | null;
  firstDetectedAt: string;
  lastDetectedAt: string;
  resolvedAt: string | null;
  advisory: {
    id: string;
    aliases: string[];
    summary: string;
    severity: Severity;
    isMalware: boolean;
    publishedAt: string | null;
    url: string;
  };
};

export type FindingsSummary = {
  open: Record<Severity, number> & { malware: number; total: number };
  lastScannedAt: string | null;
  unscannedRepositoryCount: number;
};

export type FindingsQuery = {
  page: number;
  limit: number;
  status?: FindingStatus;
  severity?: Severity;
  repositoryId?: string;
  orderBy: 'severity' | 'firstDetectedAt' | 'packageName';
  order: 'asc' | 'desc';
};

export type ScanRequest = { status: 'queued' };

export type KnownAttackId = keyof Messages['attacks'];

export type KnownAttack = {
  id: KnownAttackId;
  occurredOn: string;
  advisoryId: string;
  advisoryUrl: string;
  packages: { name: string; versions: string[] }[];
  verdict: Verdict;
  exposures: Exposure[];
};

export type KnownAttacks = { items: KnownAttack[]; coverage: Coverage };

export type PresentPackage = PackageVersion & {
  id: string;
  lockfilePath: string;
  isDirect: boolean | null;
  isDevOnly: boolean;
  introduced: CommitRef;
  introducedOnOrBefore: boolean;
  openFindingCount: number;
};

export type PackagesQuery = { page: number; limit: number; search?: string };

export const API_ERROR_CODES = [
  'VALIDATION_FAILED',
  'INVALID_REPOSITORY_URL',
  'INVALID_VERSION_RANGE',
  'REPOSITORY_NOT_ACCESSIBLE',
  'REPOSITORY_NOT_FOUND',
  'REPOSITORY_LIMIT_REACHED',
  'RATE_LIMITED',
  'ROUTE_NOT_FOUND',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];
