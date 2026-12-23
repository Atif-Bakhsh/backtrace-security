import type { ReactNode } from 'react';
import { AttackList } from '@/components/attacks/AttackList';
import { StaysTable } from '@/components/landing/StaysTable';
import { SearchForm } from '@/components/search/SearchForm';
import { Timeline } from '@/components/timeline/Timeline';
import { ButtonLink } from '@/components/ui/Button';
import { getCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import { listKnownAttacks } from '@/lib/api/client';
import { formatNumber } from '@/lib/format';
import { getLandingExample } from '@/lib/landing';
import { summarizeAttacks } from '@/lib/overview';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

const EXAMPLE = { packageName: 'debug', version: '4.4.2' };
const SHOWN_ATTACKS = 5;

const code = (chunks: ReactNode) => <bdi className="mono">{chunks}</bdi>;
const file = (chunks: ReactNode) => <bdi className="mono fileName">{chunks}</bdi>;

export default async function LandingPage() {
  const [copy, { incident, incidentTime, stays, now }, known] = await Promise.all([
    getCopy(),
    getLandingExample(),
    listKnownAttacks(),
  ]);
  const { t } = copy;
  // Before the first search every attack would read "Not found", which nobody has checked.
  const attacks = known.ok && known.data.coverage.repositoriesSearched > 0 ? known.data : null;

  return (
    <div className={`container ${styles.landing}`}>
      <section className={styles.hero}>
        <h1 className={styles.headline}>{t('landing.headline')}</h1>
        <p className={styles.lead}>{t('landing.lead')}</p>
        <SearchForm defaultQuery={EXAMPLE} />
      </section>

      <section className={styles.incident} aria-labelledby="incident-heading">
        <Timeline exposures={incident} now={now} initialTime={incidentTime} />
        <div className={styles.incidentNote}>
          <h2 id="incident-heading">{t('landing.incident.date')}</h2>
          <p>{t.rich('landing.incident.body', { code })}</p>
        </div>
      </section>

      {attacks && (
        <section className={styles.attacks}>
          <h2 className={styles.heading}>{t('landing.attacks.heading')}</h2>
          <p className={styles.attacksIntro}>
            {t('landing.attacks.body')} {summarizeAttacks(attacks, copy).note}
          </p>
          <AttackList attacks={attacks.items.slice(0, SHOWN_ATTACKS)} coverage={attacks.coverage} />
          <p className={styles.allAttacks}>
            <Link className={styles.textLink} href="/overview">
              {t('landing.attacks.all', { n: formatNumber(attacks.items.length) })}
            </Link>
          </p>
        </section>
      )}

      <section className={styles.section}>
        <h2 className={styles.heading}>{t('landing.how.heading')}</h2>
        <ol className={styles.steps}>
          <li>
            <h3>{t('landing.how.history.title')}</h3>
            <p>{t.rich('landing.how.history.body', { file })}</p>
          </li>
          <li>
            <h3>{t('landing.how.stays.title')}</h3>
            <p>{t('landing.how.stays.body')}</p>
            <StaysTable stays={stays} />
          </li>
          <li>
            <h3>{t('landing.how.answer.title')}</h3>
            <p>{t('landing.how.answer.body')}</p>
          </li>
        </ol>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>{t('landing.limits.heading')}</h2>
        <div className={styles.limits}>
          <div>
            <h3>{t('landing.limits.can.title')}</h3>
            <ul>
              <li>{t('landing.limits.can.where')}</li>
              <li>{t('landing.limits.can.when')}</li>
              <li>{t('landing.limits.can.origin')}</li>
              <li>{t('landing.limits.can.gaps')}</li>
            </ul>
          </div>
          <div>
            <h3>{t('landing.limits.cannot.title')}</h3>
            <ul>
              <li>{t('landing.limits.cannot.breached')}</li>
              <li>{t('landing.limits.cannot.safe')}</li>
              <li>{t('landing.limits.cannot.elsewhere')}</li>
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>{t('landing.access.heading')}</h2>
        <p>{t('landing.access.body')}</p>
      </section>

      <section className={styles.start}>
        <h2 className={styles.startHeading}>{t('landing.start.heading')}</h2>
        <p className={styles.startBody}>{t('landing.start.body')}</p>
        <p className={styles.actions}>
          <ButtonLink href="/overview" variant="primary">
            {t('landing.start.overview')}
          </ButtonLink>
          <ButtonLink href="/repositories">{t('landing.start.add')}</ButtonLink>
        </p>
      </section>
    </div>
  );
}
