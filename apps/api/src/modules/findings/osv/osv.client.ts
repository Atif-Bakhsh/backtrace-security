import { Injectable } from '@nestjs/common';
import type { OsvAdvisory, OsvMatch, PackageVersion } from './osv.types';

const API = 'https://api.osv.dev/v1';
const QUERIES_PER_BATCH = 1_000;
const CONCURRENT_REQUESTS = 8;
const REQUEST_TIMEOUT_MS = 30_000;

type BatchQuery = {
  package: { name: string; ecosystem: 'npm' };
  version: string;
  page_token?: string;
};
type BatchResponse = { results: { vulns?: OsvMatch[]; next_page_token?: string }[] };

@Injectable()
export class OsvClient {
  /** Returns the advisories matching each package, in the same order as the input. */
  async findMatches(packages: PackageVersion[]): Promise<OsvMatch[][]> {
    const matches: OsvMatch[][] = packages.map(() => []);
    let pending: { index: number; query: BatchQuery }[] = packages.map(
      ({ packageName, version }, index) => ({
        index,
        query: { package: { name: packageName, ecosystem: 'npm' }, version },
      }),
    );

    while (pending.length > 0) {
      const batch = pending.slice(0, QUERIES_PER_BATCH);
      pending = pending.slice(QUERIES_PER_BATCH);
      const { results } = await this.request<BatchResponse>('/querybatch', {
        queries: batch.map(({ query }) => query),
      });
      if (results.length !== batch.length) throw new Error('OSV returned an incomplete batch');

      batch.forEach(({ index, query }, position) => {
        const result = results[position];
        matches[index]?.push(...(result?.vulns ?? []));
        if (result?.next_page_token) {
          pending.push({ index, query: { ...query, page_token: result.next_page_token } });
        }
      });
    }
    return matches;
  }

  async getAdvisories(ids: string[]): Promise<OsvAdvisory[]> {
    const advisories: OsvAdvisory[] = [];
    for (let start = 0; start < ids.length; start += CONCURRENT_REQUESTS) {
      const batch = ids.slice(start, start + CONCURRENT_REQUESTS);
      advisories.push(
        ...(await Promise.all(
          batch.map((id) => this.request<OsvAdvisory>(`/vulns/${encodeURIComponent(id)}`)),
        )),
      );
    }
    return advisories;
  }

  private async request<T>(path: string, body?: unknown): Promise<T> {
    const response = await fetch(`${API}${path}`, {
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`OSV answered ${response.status} for ${path}`);
    return (await response.json()) as T;
  }
}
