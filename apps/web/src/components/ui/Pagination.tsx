import { useTranslations } from 'next-intl';
import type { Page } from '@/lib/api/types';
import { ButtonLink } from './Button';
import styles from './Pagination.module.css';

type PaginationProps = {
  meta: Page<unknown>['meta'];
  getHref: (page: number) => string;
};

export function Pagination({ meta: { page, totalPages }, getHref }: PaginationProps) {
  const t = useTranslations('common.pagination');
  if (totalPages <= 1) return null;
  return (
    <nav className={styles.pagination} aria-label={t('label')}>
      <p>{t('position', { page: String(page), total: String(totalPages) })}</p>
      <div className={styles.links}>
        {page > 1 && <ButtonLink href={getHref(page - 1)}>{t('previous')}</ButtonLink>}
        {page < totalPages && <ButtonLink href={getHref(page + 1)}>{t('next')}</ButtonLink>}
      </div>
    </nav>
  );
}
