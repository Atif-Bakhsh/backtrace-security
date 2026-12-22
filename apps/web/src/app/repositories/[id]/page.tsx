import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ChangeList } from '@/components/repositories/ChangeList';
import { RepositoryFacts } from '@/components/repositories/RepositoryFacts';
import { AutoRefresh } from '@/components/ui/AutoRefresh';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { ErrorNotice } from '@/components/ui/Notice';
import { Pagination } from '@/components/ui/Pagination';
import { getRepository, listChanges } from '@/lib/api/client';
import { parsePage } from '@/lib/query';
import { getHistoryGaps, isInProgress } from '@/lib/repository';
import styles from './page.module.css';

const PAGE_SIZE = 20;

const loadRepository = cache(getRepository);

export async function generateMetadata({
  params,
}: PageProps<'/repositories/[id]'>): Promise<Metadata> {
  const result = await loadRepository((await params).id);
  return { title: result.ok ? result.data.fullName : 'Repository unavailable' };
}

export default async function RepositoryPage({
  params,
  searchParams,
}: PageProps<'/repositories/[id]'>) {
  const { id } = await params;
  const page = parsePage((await searchParams).page);
  const [repositoryResult, changesResult] = await Promise.all([
    loadRepository(id),
    listChanges(id, page, PAGE_SIZE),
  ]);

  if (!repositoryResult.ok) {
    const { code } = repositoryResult.error;
    // A malformed id fails validation. To a visitor it is the same missing page.
    if (code === 'REPOSITORY_NOT_FOUND' || code === 'VALIDATION_FAILED') notFound();
    return (
      <div className="container page">
        <h1 className="visuallyHidden">Repository</h1>
        <ErrorNotice error={repositoryResult.error} />
      </div>
    );
  }

  const repository = repositoryResult.data;
  const gaps = getHistoryGaps(repository);

  return (
    <div className="container page">
      <p className={styles.back}>
        <Link href="/repositories">Repositories</Link>
      </p>
      <h1 className={`pageTitle ${styles.title}`}>{repository.fullName}</h1>
      <p className={styles.source}>
        {repository.url ? (
          <ExternalLink href={repository.url}>View on GitHub</ExternalLink>
        ) : (
          'Sample repository with invented people and real package versions.'
        )}
      </p>
      <RepositoryFacts repository={repository} />

      {gaps.length > 0 && (
        <section className={styles.gaps}>
          <h2 className={styles.heading}>Gaps in this history</h2>
          <ul>
            {gaps.map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.changes}>
        <h2 className={styles.heading}>Dependency changes</h2>
        {!changesResult.ok && <ErrorNotice error={changesResult.error} />}
        {changesResult.ok && changesResult.data.items.length === 0 && (
          <p className="muted">No lockfile changes have been read.</p>
        )}
        {changesResult.ok && (
          <>
            <ChangeList changes={changesResult.data.items} />
            <Pagination
              meta={changesResult.data.meta}
              getHref={(target) => `/repositories/${id}?page=${target}`}
            />
          </>
        )}
      </section>
      {isInProgress(repository) && <AutoRefresh />}
    </div>
  );
}
