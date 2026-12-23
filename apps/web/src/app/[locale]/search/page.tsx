import { Suspense } from 'react';
import { ExampleSearches } from '@/components/search/ExampleSearches';
import { SearchForm } from '@/components/search/SearchForm';
import { SearchResults, SearchResultsLoading } from '@/components/search/SearchResults';
import { getCopy } from '@/i18n/copy';
import { redirect } from '@/i18n/navigation';
import { isolate } from '@/lib/bidi';
import { buildSearchHref, firstValue, parseIncidentQuery } from '@/lib/query';
import styles from './page.module.css';

type SearchPageProps = PageProps<'/[locale]/search'>;

export async function generateMetadata({ searchParams }: SearchPageProps) {
  const [{ t }, params] = await Promise.all([getCopy(), searchParams]);
  const title = `${firstValue(params.package)} ${firstValue(params.version)}`.trim();
  return { title: title || t('search.title') };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const [{ t, locale }, params] = await Promise.all([getCopy(), searchParams]);
  const packageInput = firstValue(params.package);
  const query = parseIncidentQuery(packageInput, firstValue(params.version));
  if (query.packageName !== packageInput) redirect({ href: buildSearchHref(query), locale });

  if (!query.packageName) {
    return (
      <div className="container page">
        <h1 className="pageTitle">{t('search.heading')}</h1>
        <p className="pageIntro">{t('search.intro')}</p>
        <div className={styles.form}>
          <SearchForm />
        </div>
        <ExampleSearches />
      </div>
    );
  }

  const searched = `${query.packageName} ${query.version}`.trim();
  return (
    <div className="container page">
      <h1 className="visuallyHidden">
        {t('search.resultsFor', { query: isolate(searched, locale) })}
      </h1>
      <SearchForm defaultQuery={query} />
      <div className={styles.results}>
        <Suspense key={buildSearchHref(query)} fallback={<SearchResultsLoading />}>
          <SearchResults query={query} />
        </Suspense>
      </div>
    </div>
  );
}
