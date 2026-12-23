import { ErrorNotice } from '@/components/ui/Notice';
import { Pagination } from '@/components/ui/Pagination';
import { getCopy } from '@/i18n/copy';
import { redirect } from '@/i18n/navigation';
import { listChanges } from '@/lib/api/client';
import { isPastEnd } from '@/lib/query';
import { buildRepositoryHref } from '@/lib/repository';
import { ChangeList } from './ChangeList';

const PAGE_SIZE = 20;

export async function ChangesView({ repositoryId, page }: { repositoryId: string; page: number }) {
  const { t, locale } = await getCopy();
  const result = await listChanges(repositoryId, page, PAGE_SIZE);
  if (!result.ok) return <ErrorNotice error={result.error} />;

  const { items, meta } = result.data;
  if (isPastEnd(meta)) {
    redirect({ href: buildRepositoryHref(repositoryId, { page: meta.totalPages }), locale });
  }
  if (items.length === 0) return <p className="muted">{t('repositories.changes.empty')}</p>;
  return (
    <>
      <ChangeList changes={items} />
      <Pagination
        meta={meta}
        getHref={(target) => buildRepositoryHref(repositoryId, { page: target })}
      />
    </>
  );
}
