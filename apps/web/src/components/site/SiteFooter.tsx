import styles from './SiteFooter.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p>Backtrace reads npm lockfile history. It never installs or runs a package.</p>
        <p>All times are UTC.</p>
      </div>
    </footer>
  );
}
