import type { Page } from '@/lib/api/types';

export type SearchParams = Record<string, string | string[] | undefined>;

export type IncidentQuery = { packageName: string; version: string };

export function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

/** Accepts "debug@4.4.2" or "debug 4.4.2" pasted into the package field. */
export function parseIncidentQuery(packageInput: string, versionInput: string): IncidentQuery {
  const match = /^(@?[^@\s]+)(?:@|\s+)(.+)$/.exec(packageInput);
  if (!match || versionInput) return { packageName: packageInput, version: versionInput };
  return { packageName: match[1] ?? '', version: match[2]?.trim() ?? '' };
}

export function buildSearchHref({ packageName, version }: IncidentQuery): string {
  const query = new URLSearchParams({ package: packageName });
  if (version) query.set('version', version);
  return `/search?${query}`;
}

/** The last page number the API accepts. */
const MAX_PAGE = 10_000;

export function parsePage(value: string | string[] | undefined): number {
  const page = Number(firstValue(value));
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, MAX_PAGE) : 1;
}

/** A page that no longer exists, such as an old link after the list became shorter. */
export function isPastEnd({ page, totalPages }: Page<unknown>['meta']): boolean {
  return totalPages > 0 && page > totalPages;
}
