import { defineRouting } from 'next-intl/routing';

/** English lives at `/search`, Arabic at `/ar/search`. */
export const routing = defineRouting({
  locales: ['en', 'ar'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
});

export type Locale = (typeof routing.locales)[number];

export const directionOf = (locale: Locale) => (locale === 'ar' ? 'rtl' : 'ltr');
