import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ChangesView } from '@/components/repositories/ChangesView';
import { PackagesView } from '@/components/repositories/PackagesView';
import { RepositoryAttacks } from '@/components/repositories/RepositoryAttacks';
import { RepositoryFacts } from '@/components/repositories/RepositoryFacts';
import { RepositoryViews } from '@/components/repositories/RepositoryViews';
import { AutoRefresh } from '@/components/ui/AutoRefresh';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { ErrorNotice } from '@/components/ui/Notice';
import { getCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import { getRepository, listKnownAttacks } from '@/lib/api/client';
import { firstValue, parsePage } from '@/lib/query';
import { getHistoryGaps, isInProgress, parseRepositoryView } from '@/lib/repository';
import styles from './page.module.css';

type RepositoryPageProps = PageProps<'/[locale]/repositories/[id]'>;

const loadRepository = cache(getRepository);

export async function generateMetadata({ params }: RepositoryPageProps): Promise<Metadata> {
  const { t } = await getCopy();
  const result = await loadRepository((await params).id);
  return { title: result.ok ? result.data.fullName : t('repositories.detail.unavailable') };
}

export default async function RepositoryPage({ params, searchParams }: RepositoryPageProps) {
  const [{ id }, query, copy] = await Promise.all([params, searchParams, getCopy()]);
  const [repositoryResult, attacksResult] = await Promise.all([
    loadRepository(id),
    listKnownAttacks(),
  ]);
  const { t } = copy;

  if (!repositoryResult.ok) {
    const { code } = repositoryResult.error;
    // A malformed id fails validation. To a visitor it is the same missing page.
    if (code === 'REPOSITORY_NOT_FOUND' || code === 'VALIDATION_FAILED') notFound();
    return (
      <div className="container page">
        <h1 className="visuallyHidden">{t('repositories.detail.unavailable')}</h1>
        <ErrorNotice error={repositoryResult.error} />
      </div>
    );
  }

  const repository = repositoryResult.data;
  const gaps = getHistoryGaps(repository, copy);
  const view = parseRepositoryView(query.view);
  const page = parsePage(query.page);

  return (
    <div className="container page">
      <p className={styles.back}>
        <Link href="/repositories">{t('repositories.title')}</Link>
      </p>
      <h1 className={`pageTitle ${styles.title}`}>
        <bdi>{repository.fullName}</bdi>
      </h1>
      <p className={styles.source}>
        {repository.url ? (
          <ExternalLink href={repository.url}>{t('repositories.detail.viewOnGitHub')}</ExternalLink>
        ) : (
          t('repositories.detail.sample')
        )}
      </p>
      <RepositoryFacts repository={repository} />

      <section className={styles.section}>
        <h2 className={styles.heading}>{t('repositories.attacks.heading')}</h2>
        {attacksResult.ok ? (
          <RepositoryAttacks repository={repository} attacks={attacksResult.data.items} />
        ) : (
          <p className="muted">{t('repositories.attacks.unavailable')}</p>
        )}
      </section>

      {gaps.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.heading}>{t('repositories.gaps.heading')}</h2>
          <ul className={styles.gaps}>
            {gaps.map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.views}>
        <RepositoryViews repositoryId={id} current={view} />
      </div>
      <section aria-label={t(`repositories.views.${view}`)}>
        {view === 'packages' ? (
          <PackagesView repository={repository} search={firstValue(query.search)} page={page} />
        ) : (
          <ChangesView repositoryId={id} page={page} />
        )}
      </section>
      {isInProgress(repository) && <AutoRefresh />}
    </div>
  );
}
