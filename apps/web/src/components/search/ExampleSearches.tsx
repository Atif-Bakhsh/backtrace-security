import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { KnownAttackId } from '@/lib/api/types';
import { buildSearchHref, type IncidentQuery } from '@/lib/query';
import styles from './ExampleSearches.module.css';

const EXAMPLES: (IncidentQuery & { attack: KnownAttackId })[] = [
  { attack: 'debug-chalk-2025', packageName: 'debug', version: '4.4.2' },
  { attack: 'ua-parser-js-2021', packageName: 'ua-parser-js', version: '0.7.29' },
  { attack: 'flatmap-stream-2018', packageName: 'flatmap-stream', version: '0.1.1' },
  { attack: 'axios-2026', packageName: 'axios', version: '1.14.1' },
];

export function ExampleSearches() {
  const { t } = useCopy();
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{t('search.examples')}</h2>
      <ul>
        {EXAMPLES.map(({ attack, ...query }) => (
          <li key={attack}>
            <Link className={styles.example} href={buildSearchHref(query)}>
              <span>
                <bdi className="mono">
                  {query.packageName} {query.version}
                </bdi>
              </span>
              <span className={styles.story}>{t(`attacks.${attack}.story`)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
