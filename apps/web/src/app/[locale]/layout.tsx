import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { Geist, Geist_Mono, IBM_Plex_Sans_Arabic } from 'next/font/google';
import { notFound } from 'next/navigation';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';
import { getCopy } from '@/i18n/copy';
import { forBrowser, loadMessages } from '@/i18n/messages';
import { directionOf, routing } from '@/i18n/routing';
import '../globals.css';

// Without `adjustFontFallback: false`, Next adds a system font right after Geist, and its Arabic
// letters would be used before Plex gets a chance.
const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-geist-sans',
  adjustFontFallback: false,
});
const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  adjustFontFallback: false,
});

/** Geist has no Arabic letters. The browser downloads this only on pages that contain some. */
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500'],
  variable: '--font-plex-arabic',
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getCopy();
  return {
    title: { default: 'Backtrace', template: '%s · Backtrace' },
    description: t('common.tagline'),
  };
}

export const viewport: Viewport = { themeColor: '#0b0b0a', colorScheme: 'dark' };

type LocaleLayoutProps = { children: ReactNode; params: Promise<{ locale: string }> };

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const messages = await loadMessages(locale);

  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
      className={`${geistSans.variable} ${geistMono.variable} ${plexArabic.variable}`}
    >
      <body>
        <NextIntlClientProvider messages={forBrowser(messages)}>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
