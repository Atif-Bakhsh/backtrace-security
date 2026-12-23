import type { Copy } from '@/i18n/copy';
import type { Repository } from '@/lib/api/types';
import { formatNumber } from '@/lib/format';
import { firstValue } from '@/lib/query';

export function isInProgress({ status }: Repository): boolean {
  return status === 'queued' || status === 'indexing';
}

/** Everything that makes an answer about this repository incomplete. */
export function getHistoryGaps(repository: Repository, { t }: Copy): string[] {
  const { status, failureCode, lockfileCount, historyTruncated, skippedSnapshotCount } = repository;
  const gaps: string[] = [];
  if (failureCode) gaps.push(t(`repositories.gaps.${failureCode}`));
  if (isInProgress(repository)) gaps.push(t('repositories.gaps.inProgress'));
  if (status === 'ready' && lockfileCount === 0) gaps.push(t('repositories.gaps.noLockfile'));
  if (repository.latestSnapshotUnreadable) gaps.push(t('repositories.gaps.latestUnreadable'));
  if (historyTruncated) gaps.push(t('repositories.gaps.truncated'));
  if (skippedSnapshotCount > 0) {
    const values = { count: skippedSnapshotCount, n: formatNumber(skippedSnapshotCount) };
    gaps.push(t('repositories.gaps.skipped', values));
  }
  return gaps;
}

export type RepositoryView = 'changes' | 'packages';

export function parseRepositoryView(value: string | string[] | undefined): RepositoryView {
  return firstValue(value) === 'packages' ? 'packages' : 'changes';
}

type RepositoryHrefOptions = { view?: RepositoryView; search?: string; page?: number };

export function buildRepositoryHref(
  id: string,
  { view = 'changes', search = '', page = 1 }: RepositoryHrefOptions = {},
): string {
  const params = new URLSearchParams();
  if (view !== 'changes') params.set('view', view);
  if (search) params.set('search', search);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `/repositories/${id}?${query}` : `/repositories/${id}`;
}
