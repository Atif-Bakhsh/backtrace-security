import type { NextRequest } from 'next/server';
import { suggestPackages } from '@/lib/api/client';

/** The browser cannot reach the API itself. No suggestions is a normal answer, not an error. */
export async function GET(request: NextRequest) {
  const prefix = request.nextUrl.searchParams.get('prefix')?.trim();
  const result = prefix ? await suggestPackages(prefix) : undefined;
  return Response.json({ items: result?.ok ? result.data.items : [] });
}
