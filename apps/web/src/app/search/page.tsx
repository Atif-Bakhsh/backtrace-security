import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { ExampleSearches } from '@/components/search/ExampleSearches';
import { SearchForm } from '@/components/search/SearchForm';
import { SearchResults, SearchResultsLoading } from '@/components/search/SearchResults';
import { buildSearchHref, firstValue, parseIncidentQuery } from '@/lib/query';
import styles from './page.module.css';

export async function generateMetadata({ searchParams }: PageProps<'/search'>) {
  const params = await searchParams;
  const title = `${firstValue(params.package)} ${firstValue(params.version)}`.trim();
  return { title: title || 'Search' };
}

export default async function SearchPage({ searchParams }: PageProps<'/search'>) {
  const params = await searchParams;
  const packageInput = firstValue(params.package);
  const query = parseIncidentQuery(packageInput, firstValue(params.version));
  if (query.packageName !== packageInput) redirect(buildSearchHref(query));

  if (!query.packageName) {
    return (
      <div className="container page">
        <h1 className="pageTitle">Search dependency history</h1>
        <p className="pageIntro">
          Enter an npm package, and a version if you know it. The search covers every lockfile
          version Backtrace has read, including ones replaced long ago.
        </p>
        <div className={styles.form}>
          <SearchForm />
        </div>
        <ExampleSearches />
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="visuallyHidden">
        Search results for {query.packageName} {query.version}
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
