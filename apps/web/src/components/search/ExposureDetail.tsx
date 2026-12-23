import type { ReactNode } from 'react';
import { CommitLabel } from '@/components/ui/CommitLabel';
import { StatusText } from '@/components/ui/StatusText';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { CommitRef, Exposure } from '@/lib/api/types';
import { isolate } from '@/lib/bidi';
import { formatDateTime } from '@/lib/format';
import { describeDuration, describeOrigin, getNextSteps } from '@/lib/incident';
import styles from './ExposureDetail.module.css';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.fact}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function CommitFact({ commit, onOrBefore }: { commit: CommitRef; onOrBefore?: boolean }) {
  const { t, locale } = useCopy();
  const date = formatDateTime(commit.committedAt, locale);
  return (
    <>
      <span className="mono">{onOrBefore ? t('search.detail.onOrBefore', { date }) : date}</span>
      <span className={styles.commit}>
        <CommitLabel commit={commit} />{' '}
        {t('common.commit.by', { author: isolate(commit.authorName, locale) })}
      </span>
      <span className={styles.commit}>
        <bdi>{commit.subject}</bdi>
      </span>
    </>
  );
}

export function ExposureDetail({ exposure }: { exposure: Exposure }) {
  const copy = useCopy();
  const { t } = copy;
  const { repository, packageName, version, introduced, removed } = exposure;
  const isPresent = exposure.status === 'present';

  return (
    <article className={styles.detail}>
      <header className={styles.header}>
        <h3 className={styles.title}>
          <Link href={`/repositories/${repository.id}`}>
            <bdi>{repository.fullName}</bdi>
          </Link>
        </h3>
        <p>
          <bdi className="mono">
            {packageName} {version}
          </bdi>
        </p>
        <p className={styles.status}>
          <StatusText tone={isPresent ? 'present' : 'neutral'}>
            {t(isPresent ? 'search.detail.present' : 'search.detail.removed')}
          </StatusText>
        </p>
      </header>

      <div className={styles.body}>
        <dl className={styles.facts}>
          <Fact label={t('search.detail.introduced')}>
            <CommitFact commit={introduced} onOrBefore={exposure.introducedOnOrBefore} />
          </Fact>
          <Fact label={t('search.detail.removed')}>
            {removed ? (
              <CommitFact commit={removed} onOrBefore={exposure.removedOnOrBefore} />
            ) : (
              t('search.detail.notRemoved')
            )}
          </Fact>
          <Fact label={t('search.detail.duration')}>{describeDuration(exposure, copy)}</Fact>
          <Fact label={t('search.detail.origin')}>
            <span className={exposure.dependencyPath ? 'mono' : undefined}>
              {describeOrigin(exposure, copy)}
            </span>
            {exposure.isDevOnly && (
              <span className={styles.commit}>{t('search.detail.devOnly')}</span>
            )}
          </Fact>
          <Fact label={t('search.detail.lockfile')}>
            <bdi className="mono">{exposure.lockfilePath}</bdi>
          </Fact>
        </dl>

        <section className={styles.steps}>
          <h4>{t('search.detail.steps')}</h4>
          <ol>
            {getNextSteps(exposure, copy).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}
