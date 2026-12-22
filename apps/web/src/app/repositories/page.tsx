import type { Metadata } from 'next';
import { AddRepositoryForm } from '@/components/repositories/AddRepositoryForm';
import { RepositoryTable } from '@/components/repositories/RepositoryTable';
import { AutoRefresh } from '@/components/ui/AutoRefresh';
import { ErrorNotice, Notice } from '@/components/ui/Notice';
import { listRepositories } from '@/lib/api/client';
import { isInProgress } from '@/lib/repository';
import styles from './page.module.css';

export const metadata: Metadata = { title: 'Repositories' };

export default async function RepositoriesPage() {
  const result = await listRepositories();
  const repositories = result.ok ? result.data.items : [];

  return (
    <div className="container page">
      <h1 className="pageTitle">Repositories</h1>
      <p className="pageIntro">
        Backtrace reads every version of <span className="mono fileName">package-lock.json</span> on
        the default branch.
      </p>
      <div className={styles.form}>
        <AddRepositoryForm />
      </div>

      {!result.ok && <ErrorNotice error={result.error} />}
      {result.ok && repositories.length === 0 && (
        <Notice title="No repositories yet">
          <p>Add one above to start reading its history.</p>
        </Notice>
      )}
      {repositories.length > 0 && <RepositoryTable repositories={repositories} />}
      {repositories.some(isInProgress) && <AutoRefresh />}
    </div>
  );
}
