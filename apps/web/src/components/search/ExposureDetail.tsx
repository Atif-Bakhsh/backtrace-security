import type { ReactNode } from 'react';
import Link from 'next/link';
import { CommitLabel } from '@/components/ui/CommitLabel';
import { StatusText } from '@/components/ui/StatusText';
import type { CommitRef, Exposure } from '@/lib/api/types';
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
  return (
    <>
      <span className="mono">
        {onOrBefore && 'on or before '}
        {formatDateTime(commit.committedAt)}
      </span>
      <span className={styles.commit}>
        <CommitLabel commit={commit} /> by {commit.authorName}
      </span>
      <span className={styles.commit}>{commit.subject}</span>
    </>
  );
}

export function ExposureDetail({ exposure }: { exposure: Exposure }) {
  const { repository, packageName, version, introduced, removed } = exposure;
  const isPresent = exposure.status === 'present';

  return (
    <article className={styles.detail}>
      <header className={styles.header}>
        <h3 className={styles.title}>
          <Link href={`/repositories/${repository.id}`}>{repository.fullName}</Link>
        </h3>
        <p className="mono">
          {packageName} {version}
        </p>
        <p className={styles.status}>
          <StatusText tone={isPresent ? 'present' : 'neutral'}>
            {isPresent ? 'Still present' : 'Removed'}
          </StatusText>
        </p>
      </header>

      <div className={styles.body}>
        <dl className={styles.facts}>
          <Fact label="Introduced">
            <CommitFact commit={introduced} onOrBefore={exposure.introducedOnOrBefore} />
          </Fact>
          <Fact label="Removed">
            {removed ? (
              <CommitFact commit={removed} onOrBefore={exposure.removedOnOrBefore} />
            ) : (
              'Not removed yet'
            )}
          </Fact>
          <Fact label="In the lockfile for">{describeDuration(exposure)}</Fact>
          <Fact label="Came in as">
            <span className={exposure.dependencyPath ? 'mono' : undefined}>
              {describeOrigin(exposure)}
            </span>
            {exposure.isDevOnly && <span className={styles.commit}>Development only</span>}
          </Fact>
          <Fact label="Lockfile">
            <span className="mono">{exposure.lockfilePath}</span>
          </Fact>
        </dl>

        <section className={styles.steps}>
          <h4>If this version is compromised</h4>
          <ol>
            {getNextSteps(exposure).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}
