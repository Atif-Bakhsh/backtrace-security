import type { FindingsQuery, Severity } from '@/lib/api/types';
import { firstValue, parsePage, type SearchParams } from '@/lib/query';

export const SEVERITIES = [
  'critical',
  'high',
  'moderate',
  'low',
  'unknown',
] as const satisfies Severity[];
const ORDER_FIELDS = ['severity', 'firstDetectedAt', 'packageName'] as const;
const PAGE_SIZE = 25;

export type OrderField = FindingsQuery['orderBy'];

function pick<T extends string>(value: string, allowed: readonly T[]): T | undefined {
  return allowed.find((option) => option === value);
}

/** Open findings are the default view; `status=all` asks for everything. */
export function parseFindingsQuery(params: SearchParams): FindingsQuery {
  const status = pick(firstValue(params.status), ['open', 'resolved', 'all']) ?? 'open';
  return {
    page: parsePage(params.page),
    limit: PAGE_SIZE,
    status: status === 'all' ? undefined : status,
    severity: pick(firstValue(params.severity), SEVERITIES),
    repositoryId: firstValue(params.repositoryId) || undefined,
    orderBy: pick(firstValue(params.orderBy), ORDER_FIELDS) ?? 'severity',
    order: pick(firstValue(params.order), ['asc', 'desc']) ?? 'desc',
  };
}

/** Any change other than paging returns to the first page. */
export function buildAlertsHref(query: FindingsQuery, changes: Partial<FindingsQuery>): string {
  const next = { ...query, page: 1, ...changes };
  const params = new URLSearchParams();
  if (next.status !== 'open') params.set('status', next.status ?? 'all');
  if (next.severity) params.set('severity', next.severity);
  if (next.repositoryId) params.set('repositoryId', next.repositoryId);
  if (next.orderBy !== 'severity' || next.order !== 'desc') {
    params.set('orderBy', next.orderBy);
    params.set('order', next.order);
  }
  if (next.page > 1) params.set('page', String(next.page));
  const search = params.toString();
  return search ? `/alerts?${search}` : '/alerts';
}

export function getNextOrder(query: FindingsQuery, field: OrderField): FindingsQuery['order'] {
  if (query.orderBy === field) return query.order === 'desc' ? 'asc' : 'desc';
  return field === 'packageName' ? 'asc' : 'desc';
}
