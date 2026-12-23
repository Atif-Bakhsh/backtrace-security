import type { RepositoryEntity } from '../entities/repository.entity';

export type RepositoryResponse = Pick<
  RepositoryEntity,
  | 'id'
  | 'source'
  | 'owner'
  | 'name'
  | 'fullName'
  | 'url'
  | 'defaultBranch'
  | 'status'
  | 'failureCode'
  | 'lockfileCount'
  | 'snapshotCount'
  | 'skippedSnapshotCount'
  | 'latestSnapshotUnreadable'
  | 'historyTruncated'
> & {
  openFindingCount: number;
  indexedAt: string | null;
  checkedAt: string | null;
  lastScannedAt: string | null;
  createdAt: string;
};

export type RepositorySummary = Pick<RepositoryEntity, 'id' | 'fullName' | 'source'>;

export function toRepositoryResponse(
  repository: RepositoryEntity,
  openFindingCount: number,
): RepositoryResponse {
  return {
    id: repository.id,
    source: repository.source,
    owner: repository.owner,
    name: repository.name,
    fullName: repository.fullName,
    url: repository.url,
    defaultBranch: repository.defaultBranch,
    status: repository.status,
    failureCode: repository.failureCode,
    lockfileCount: repository.lockfileCount,
    snapshotCount: repository.snapshotCount,
    skippedSnapshotCount: repository.skippedSnapshotCount,
    latestSnapshotUnreadable: repository.latestSnapshotUnreadable,
    historyTruncated: repository.historyTruncated,
    openFindingCount,
    indexedAt: repository.indexedAt?.toISOString() ?? null,
    checkedAt: repository.checkedAt?.toISOString() ?? null,
    lastScannedAt: repository.lastScannedAt?.toISOString() ?? null,
    createdAt: repository.createdAt.toISOString(),
  };
}

export function toRepositorySummary({ id, fullName, source }: RepositoryEntity): RepositorySummary {
  return { id, fullName, source };
}
