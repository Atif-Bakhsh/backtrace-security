import type { ReactNode } from 'react';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { IncidentSearchResult } from '@/lib/api/types';
import { isolate } from '@/lib/bidi';
import { buildSearchHref } from '@/lib/query';
import styles from './NoMatchSteps.module.css';

const linkTo = (href: string) =>
  function StepLink(chunks: ReactNode) {
    return (
      <Link className={styles.link} href={href}>
        {chunks}
      </Link>
    );
  };

export function NoMatchSteps({ query, coverage }: IncidentSearchResult) {
  const { t, locale } = useCopy();
  const { packageName, versionRange } = query;

  return (
    <section className={styles.next}>
      <h2 className={styles.heading}>{t('search.noMatch.heading')}</h2>
      <ul className={styles.steps}>
        {coverage.repositoriesSearched === 0 ? (
          <li>{t.rich('search.noMatch.addRepository', { link: linkTo('/repositories') })}</li>
        ) : (
          <>
            {versionRange && (
              <li>
                {t.rich('search.noMatch.allVersions', {
                  package: isolate(packageName, locale),
                  link: linkTo(buildSearchHref({ packageName, version: '' })),
                })}
              </li>
            )}
            <li>{t('search.noMatch.otherPackages')}</li>
            <li>{t.rich('search.noMatch.knownAttacks', { link: linkTo('/overview') })}</li>
          </>
        )}
      </ul>
    </section>
  );
}
