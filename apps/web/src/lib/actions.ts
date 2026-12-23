'use server';

import { revalidatePath } from 'next/cache';
import { addRepository, startScan, type ApiError } from '@/lib/api/client';

export type AddRepositoryState =
  | { status: 'idle' }
  | { status: 'error'; code: ApiError['code']; url: string }
  | { status: 'queued' | 'exists'; fullName: string };

export async function addRepositoryAction(
  _previous: AddRepositoryState,
  formData: FormData,
): Promise<AddRepositoryState> {
  const url = String(formData.get('url') ?? '').trim();
  if (!url) return { status: 'error', code: 'INVALID_REPOSITORY_URL', url };

  const result = await addRepository(url);
  if (!result.ok) {
    // The address is the only input, so a failed validation is always about the address.
    const { code } = result.error;
    return {
      status: 'error',
      code: code === 'VALIDATION_FAILED' ? 'INVALID_REPOSITORY_URL' : code,
      url,
    };
  }

  revalidatePath('/[locale]/repositories', 'page');
  const { fullName, status } = result.data;
  return { status: status === 'queued' ? 'queued' : 'exists', fullName };
}

export type StartScanResult = { ok: true } | { ok: false; code: ApiError['code'] };

export async function startScanAction(): Promise<StartScanResult> {
  const result = await startScan();
  if (!result.ok) return { ok: false, code: result.error.code };
  revalidatePath('/[locale]/alerts', 'page');
  return { ok: true };
}
