import type { Locale } from '@/i18n/routing';

const FIRST_STRONG_ISOLATE = '\u2068';
const POP_ISOLATE = '\u2069';

/** Does for plain strings what <bdi> does for elements: "@scope/name" keeps its order in Arabic. */
export function isolate(text: string, locale: Locale): string {
  return locale === 'ar' ? `${FIRST_STRONG_ISOLATE}${text}${POP_ISOLATE}` : text;
}
