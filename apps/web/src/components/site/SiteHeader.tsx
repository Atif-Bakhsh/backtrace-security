import Link from 'next/link';
import { LogoMark } from './LogoMark';
import { SiteNav } from './SiteNav';
import styles from './SiteHeader.module.css';

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link className={styles.home} href="/">
          <LogoMark />
          Backtrace
        </Link>
        <SiteNav />
      </div>
    </header>
  );
}
