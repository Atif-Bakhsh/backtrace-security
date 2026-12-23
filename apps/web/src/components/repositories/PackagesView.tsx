import type { ReactNode } from 'react';
import { ErrorNotice } from '@/components/ui/Notice';
import { Pagination } from '@/components/ui/Pagination';
import { getCopy } from '@/i18n/copy';
import { redirect } from '@/i18n/navigation';
import { listPackages } from '@/lib/api/client';
import type { Repository } from '@/lib/api/types';
import { formatNumber } from '@/lib/format';
import { isPastEnd } from '@/lib/query';
import { buildRepositoryHref } from '@/lib/repository';
import { PackageSearch } from './PackageSearch';
import { PackageTable } from './PackageTable';
import styles from './PackagesView.module.css';

const PAGE_SIZE = 50;

type PackagesViewProps = { repository: Repository; search: string; page: number };

export async function PackagesView({ repository, search, page }: PackagesViewProps) {
  const { t, locale } = await getCopy();
  const result = await listPackages(repository.id, { page, limit: PAGE_SIZE, search });
  if (!result.ok) return <ErrorNotice error={result.error} />;

  const { items, meta } = result.data;
  if (isPastEnd(meta)) {
    redirect({
      href: buildRepositoryHref(repository.id, { view: 'packages', search, page: meta.totalPages }),
      locale,
    });
  }
  const values = {
    count: meta.total,
    n: formatNumber(meta.total),
    search,
    name: (chunks: ReactNode) => <bdi className="mono">{chunks}</bdi>,
  };

  if (meta.total === 0 && !search) {
    return <p className="muted">{t('repositories.packages.empty')}</p>;
  }
  return (
    <>
      <PackageSearch repositoryId={repository.id} search={search} />
      <p className={styles.summary}>
        {meta.total === 0
          ? t.rich('repositories.packages.noMatch', values)
          : t.rich(`repositories.packages.${search ? 'matching' : 'total'}`, values)}
      </p>
      {items.length > 0 && <PackageTable packages={items} repository={repository} />}
      <Pagination
        meta={meta}
        getHref={(target) =>
          buildRepositoryHref(repository.id, { view: 'packages', search, page: target })
        }
      />
    </>
  );
}
