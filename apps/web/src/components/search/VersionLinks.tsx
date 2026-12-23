import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { Exposure } from '@/lib/api/types';
import { isolate } from '@/lib/bidi';
import { formatNumber } from '@/lib/format';
import { buildSearchHref } from '@/lib/query';
import styles from './VersionLinks.module.css';

const MAX_LINKS = 12;

type VersionLinksProps = { packageName: string; exposures: Exposure[] };

/** A search without a version matches ordinary versions too, so this says so and narrows it. */
export function VersionLinks({ packageName, exposures }: VersionLinksProps) {
  const { t, locale } = useCopy();
  const versions = [...new Set(exposures.map(({ version }) => version))];
  const count = versions.length;
  const hiddenCount = count - MAX_LINKS;

  return (
    <div className={styles.versions}>
      <p>
        {t('search.versions.explanation', {
          package: isolate(packageName, locale),
          count,
          n: formatNumber(count),
        })}
      </p>
      <ul className={styles.links} aria-label={t('search.versions.label')}>
        {versions.slice(0, MAX_LINKS).map((version) => (
          <li key={version}>
            <Link className={styles.link} href={buildSearchHref({ packageName, version })}>
              <bdi className="mono">{version}</bdi>
            </Link>
          </li>
        ))}
        {hiddenCount > 0 && <li>{t('search.versions.more', { n: formatNumber(hiddenCount) })}</li>}
      </ul>
    </div>
  );
}
