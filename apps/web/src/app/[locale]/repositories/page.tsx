import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AddRepositoryForm } from '@/components/repositories/AddRepositoryForm';
import { RepositoryTable } from '@/components/repositories/RepositoryTable';
import { AutoRefresh } from '@/components/ui/AutoRefresh';
import { ErrorNotice, Notice } from '@/components/ui/Notice';
import { getCopy } from '@/i18n/copy';
import { listRepositories } from '@/lib/api/client';
import { isInProgress } from '@/lib/repository';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getCopy();
  return { title: t('repositories.title') };
}

export default async function RepositoriesPage() {
  const [{ t }, result] = await Promise.all([getCopy(), listRepositories()]);
  const repositories = result.ok ? result.data.items : [];

  return (
    <div className="container page">
      <h1 className="pageTitle">{t('repositories.title')}</h1>
      <p className="pageIntro">
        {t.rich('repositories.intro', {
          file: (chunks: ReactNode) => <bdi className="mono fileName">{chunks}</bdi>,
        })}
      </p>
      <div className={styles.form}>
        <AddRepositoryForm />
      </div>

      {!result.ok && <ErrorNotice error={result.error} />}
      {result.ok && repositories.length === 0 && (
        <Notice title={t('repositories.empty.title')}>
          <p>{t('repositories.empty.body')}</p>
        </Notice>
      )}
      {repositories.length > 0 && <RepositoryTable repositories={repositories} />}
      {repositories.some(isInProgress) && <AutoRefresh />}
    </div>
  );
}
