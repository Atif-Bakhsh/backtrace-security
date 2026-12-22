import Link from 'next/link';
import { StaysTable } from '@/components/landing/StaysTable';
import { SearchForm } from '@/components/search/SearchForm';
import { Timeline } from '@/components/timeline/Timeline';
import { ButtonLink } from '@/components/ui/Button';
import { getLandingExample } from '@/lib/landing';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

const EXAMPLE = { packageName: 'debug', version: '4.4.2' };

export default async function LandingPage() {
  const { incident, incidentTime, stays, now } = await getLandingExample();

  return (
    <div className={`container ${styles.landing}`}>
      <section className={styles.hero}>
        <h1 className={styles.headline}>Know if a compromised package reached your code.</h1>
        <p className={styles.lead}>
          Backtrace searches every past version of your npm lockfiles and names the pull request
          that brought a package in, the date it left, and how long it stayed.
        </p>
        <SearchForm defaultQuery={EXAMPLE} />
      </section>

      <section className={styles.incident} aria-labelledby="incident-heading">
        <Timeline exposures={incident} now={now} initialTime={incidentTime} />
        <div className={styles.incidentNote}>
          <h2 id="incident-heading">8 September 2025</h2>
          <p>
            Malicious versions of <span className="mono">debug</span> and{' '}
            <span className="mono">chalk</span> were published to npm from a hijacked maintainer
            account. Two sample repositories picked them up. A scanner that looks at today&apos;s
            code finds neither.
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>How it works</h2>
        <ol className={styles.steps}>
          <li>
            <h3>It reads history, not just the current files</h3>
            <p>
              Git keeps every version of <span className="mono fileName">package-lock.json</span>.
              Backtrace lists the commits that changed one and downloads only those file versions,
              oldest first.
            </p>
          </li>
          <li>
            <h3>It stores stays, not snapshots</h3>
            <p>
              A lockfile with 1,000 packages that changed 500 times would fill 500,000 rows, most of
              them repeats. Backtrace keeps one row for each stay: the commit that introduced a
              version and the commit that removed it.
            </p>
            <StaysTable stays={stays} />
          </li>
          <li>
            <h3>It answers with a change, not a score</h3>
            <p>
              A search looks up the package and version across all repositories and returns the pull
              request, author, dates and duration. Once a day, the versions present now are also
              checked against the OSV advisory database.
            </p>
          </li>
        </ol>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>What this can and cannot tell you</h2>
        <div className={styles.limits}>
          <div>
            <h3>It can tell you</h3>
            <ul>
              <li>Which repositories had a package version on their default branch.</li>
              <li>When it arrived, through which change, and when it left.</li>
              <li>Which direct dependency brought it in, when the lockfile records it.</li>
              <li>Which repositories were not fully read, and why.</li>
            </ul>
          </div>
          <div>
            <h3>It cannot tell you</h3>
            <ul>
              <li>
                That you were breached. A lockfile shows a version was specified, not that it was
                installed or ran.
              </li>
              <li>That you are safe. No match only covers the history that was searched.</li>
              <li>What happened on other branches, or on machines that ignored the lockfile.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>What it needs access to</h2>
        <div className={styles.access}>
          <p>
            A public GitHub repository URL. There is no token to create and nothing to install.
            Access is read-only, lockfiles are parsed as data, and no package is ever downloaded or
            run.
          </p>
          <p className={styles.actions}>
            <ButtonLink href="/repositories" variant="primary">
              Add a repository
            </ButtonLink>
            <Link className={styles.textLink} href="/search">
              Search the sample data
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
