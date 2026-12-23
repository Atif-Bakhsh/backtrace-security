'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { SECTIONS } from './sections';
import styles from './SiteHeader.module.css';

export function SiteNav() {
  const t = useTranslations('common.nav');
  const pathname = usePathname();
  return (
    <nav className={styles.nav} aria-label={t('label')}>
      <ul className={styles.links}>
        {SECTIONS.map((section) => (
          <li key={section}>
            <Link
              className={styles.link}
              href={`/${section}`}
              aria-current={pathname.startsWith(`/${section}`) ? 'page' : undefined}
            >
              {t(section)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
