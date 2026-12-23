'use client';

import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link, usePathname } from '@/i18n/navigation';
import styles from './SiteHeader.module.css';

const OTHER = {
  en: { locale: 'ar', label: 'العربية' },
  ar: { locale: 'en', label: 'English' },
} as const;

/** Opens the same page, with the same search, in the other language. */
export function LanguageSwitch() {
  const { locale, label } = OTHER[useLocale()];
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return (
    <Link
      className={styles.language}
      href={search ? `${pathname}?${search}` : pathname}
      locale={locale}
      lang={locale}
    >
      {label}
    </Link>
  );
}
