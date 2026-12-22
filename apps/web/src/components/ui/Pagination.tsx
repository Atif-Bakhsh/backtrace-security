import type { Page } from '@/lib/api/types';
import { ButtonLink } from './Button';
import styles from './Pagination.module.css';

type PaginationProps = {
  meta: Page<unknown>['meta'];
  getHref: (page: number) => string;
};

export function Pagination({ meta: { page, totalPages }, getHref }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav className={styles.pagination} aria-label="Pages">
      <p>
        Page {page} of {totalPages}
      </p>
      <div className={styles.links}>
        {page > 1 && <ButtonLink href={getHref(page - 1)}>Previous</ButtonLink>}
        {page < totalPages && <ButtonLink href={getHref(page + 1)}>Next</ButtonLink>}
      </div>
    </nav>
  );
}
