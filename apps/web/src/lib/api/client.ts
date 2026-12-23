import 'server-only';
import { headers } from 'next/headers';
import {
  API_ERROR_CODES,
  type ApiErrorCode,
  type DependencyChange,
  type Finding,
  type FindingsQuery,
  type FindingsSummary,
  type IncidentSearchResult,
  type KnownAttacks,
  type Page,
  type PackagesQuery,
  type PresentPackage,
  type Repository,
  type ScanRequest,
} from './types';

const API_URL = process.env.API_URL ?? 'http://localhost:3001/api/v1';
const TIMEOUT_MS = 10_000;

/** Only the code is used: pages have their own words for it, in both languages. */
export type ApiError = { code: ApiErrorCode | 'API_UNAVAILABLE' };
/** `receivedAt` gives a page one server-side "now" to render from. */
export type ApiResult<T> =
  { ok: true; data: T; receivedAt: number } | { ok: false; error: ApiError };

const UNAVAILABLE: ApiError = { code: 'API_UNAVAILABLE' };

const ERROR_CODES = new Set<string>(API_ERROR_CODES);

function isApiError(body: unknown): body is ApiError {
  return (
    typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    typeof body.code === 'string' &&
    ERROR_CODES.has(body.code)
  );
}

async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { ...init?.headers, ...(await forwardedAddress()) },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body: unknown = await response.json();
    if (response.ok) return { ok: true, data: body as T, receivedAt: Date.now() };
    return { ok: false, error: isApiError(body) ? body : UNAVAILABLE };
  } catch {
    return { ok: false, error: UNAVAILABLE };
  }
}

/** Lets the API rate limit each visitor. Without it they would all share this server's address. */
async function forwardedAddress(): Promise<Record<string, string>> {
  const address = (await headers()).get('x-forwarded-for');
  return address ? { 'x-forwarded-for': address } : {};
}

function toQueryString(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  return query.toString();
}

export function listRepositories() {
  return request<{ items: Repository[] }>('/repositories');
}

export function getRepository(id: string) {
  return request<Repository>(`/repositories/${encodeURIComponent(id)}`);
}

export function listChanges(repositoryId: string, page: number, limit: number) {
  const query = toQueryString({ page, limit });
  return request<Page<DependencyChange>>(
    `/repositories/${encodeURIComponent(repositoryId)}/changes?${query}`,
  );
}

export function addRepository(url: string) {
  return request<Repository>('/repositories', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url }),
  });
}

export function searchIncidents(packageName: string, version?: string) {
  const query = toQueryString({ package: packageName, version });
  return request<IncidentSearchResult>(`/incidents/search?${query}`);
}

export function listFindings(query: FindingsQuery) {
  return request<Page<Finding>>(`/findings?${toQueryString(query)}`);
}

export function getFindingsSummary() {
  return request<FindingsSummary>('/findings/summary');
}

export function startScan() {
  return request<ScanRequest>('/scans', { method: 'POST' });
}

export function listKnownAttacks() {
  return request<KnownAttacks>('/incidents/known');
}

export function listPackages(repositoryId: string, query: PackagesQuery) {
  return request<Page<PresentPackage>>(
    `/repositories/${encodeURIComponent(repositoryId)}/packages?${toQueryString(query)}`,
  );
}

export function suggestPackages(prefix: string) {
  return request<{ items: string[] }>(`/packages?${toQueryString({ prefix })}`);
}
