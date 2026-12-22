import Link from 'next/link';
import { buildSearchHref } from '@/lib/query';
import styles from './ExampleSearches.module.css';

const EXAMPLES = [
  {
    packageName: 'debug',
    version: '4.4.2',
    story: 'Published on 8 September 2025 from a hijacked maintainer account.',
  },
  {
    packageName: 'chalk',
    version: '5.6.1',
    story: 'Part of the same September 2025 incident.',
  },
  {
    packageName: 'ua-parser-js',
    version: '0.7.29',
    story: 'October 2021. Installed a cryptocurrency miner and a password stealer.',
  },
  {
    packageName: 'flatmap-stream',
    version: '0.1.1',
    story: 'Autumn 2018. Reached projects through event-stream.',
  },
];

export function ExampleSearches() {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>Incidents to try</h2>
      <ul>
        {EXAMPLES.map(({ story, ...query }) => (
          <li key={query.packageName}>
            <Link className={styles.example} href={buildSearchHref(query)}>
              <span className="mono">
                {query.packageName} {query.version}
              </span>
              <span className={styles.story}>{story}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
