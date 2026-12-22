'use server';

import { revalidatePath } from 'next/cache';
import { addRepository, startScan } from '@/lib/api/client';

export type AddRepositoryState =
  | { status: 'idle' }
  | { status: 'error'; message: string; url: string }
  | { status: 'added'; message: string };

export async function addRepositoryAction(
  _previous: AddRepositoryState,
  formData: FormData,
): Promise<AddRepositoryState> {
  const url = String(formData.get('url') ?? '').trim();
  if (!url) return { status: 'error', message: 'Enter a GitHub repository URL.', url };

  const result = await addRepository(url);
  if (!result.ok) return { status: 'error', message: result.error.message, url };

  revalidatePath('/repositories');
  const { fullName, status } = result.data;
  return {
    status: 'added',
    message:
      status === 'queued'
        ? `${fullName} is queued. Reading its history can take a few minutes.`
        : `${fullName} is already in the list.`,
  };
}

export type StartScanResult = { ok: true } | { ok: false; message: string };

export async function startScanAction(): Promise<StartScanResult> {
  const result = await startScan();
  return result.ok ? { ok: true } : { ok: false, message: result.error.message };
}
