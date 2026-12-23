import { useTranslations } from 'next-intl';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { Link } from '@/i18n/navigation';
import { LogoMark } from './LogoMark';
import { SECTIONS } from './sections';
import styles from './SiteFooter.module.css';

const SOURCE_URL = 'https://github.com/Atif-Bakhsh/backtrace-security';

export function SiteFooter() {
  const t = useTranslations('common');
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.about}>
          <p className={styles.name}>
            <LogoMark size={20} /> Backtrace
          </p>
          <p>{t('footer.promise')}</p>
          <p>{t('footer.utc')}</p>
        </div>
        <nav aria-labelledby="footer-product">
          <h2 id="footer-product">{t('footer.product')}</h2>
          <ul>
            {SECTIONS.map((section) => (
              <li key={section}>
                <Link href={`/${section}`}>{t(`nav.${section}`)}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-project">
          <h2 id="footer-project">{t('footer.project')}</h2>
          <ul>
            <li>
              <ExternalLink href={SOURCE_URL}>{t('footer.source')}</ExternalLink>
            </li>
            <li>
              <ExternalLink href="https://osv.dev">{t('footer.data')}</ExternalLink>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
