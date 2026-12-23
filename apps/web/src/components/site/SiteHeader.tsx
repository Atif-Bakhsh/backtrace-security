import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { LanguageSwitch } from './LanguageSwitch';
import { LogoMark } from './LogoMark';
import { SiteNav } from './SiteNav';
import styles from './SiteHeader.module.css';

export function SiteHeader() {
  const t = useTranslations('common.nav');
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link className={styles.home} href="/" aria-label={t('home')}>
          <LogoMark />
          Backtrace
        </Link>
        <SiteNav />
        <LanguageSwitch />
      </div>
    </header>
  );
}
