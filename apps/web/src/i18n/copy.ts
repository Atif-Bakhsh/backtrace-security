import { useLocale, useTranslations } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import type { Locale } from './routing';

/** What a plain function needs in order to write a sentence in the visitor's language. */
export type Copy = { t: ReturnType<typeof useTranslations<never>>; locale: Locale };

export function useCopy(): Copy {
  return { t: useTranslations(), locale: useLocale() };
}

/** The same, for async server components. */
export async function getCopy(): Promise<Copy> {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  return { t, locale };
}
