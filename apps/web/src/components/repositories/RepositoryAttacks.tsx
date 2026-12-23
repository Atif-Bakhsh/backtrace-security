import { AttackOutcome } from '@/components/attacks/AttackOutcome';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { KnownAttack, Repository } from '@/lib/api/types';
import { formatNumber } from '@/lib/format';
import { attacksInRepository, groupByVersion } from '@/lib/overview';
import { buildSearchHref } from '@/lib/query';
import styles from './RepositoryAttacks.module.css';

type RepositoryAttacksProps = { repository: Repository; attacks: KnownAttack[] };

export function RepositoryAttacks({ repository, attacks }: RepositoryAttacksProps) {
  const { t } = useCopy();
  if (!repository.indexedAt)
    return <p className="muted">{t('repositories.attacks.notSearched')}</p>;

  const reached = attacksInRepository(attacks, repository.id);
  if (reached.length === 0) {
    return (
      <p className="muted">{t('repositories.attacks.none', { n: formatNumber(attacks.length) })}</p>
    );
  }
  return (
    <ul className={styles.attacks}>
      {reached.map(({ id, verdict, exposures }) => (
        <li key={id} className={styles.attack}>
          <AttackOutcome verdict={verdict} />
          <span>{t(`attacks.${id}.name`)}</span>
          {groupByVersion(exposures).map(({ packageName, version, repositories: [match] }) => (
            <span key={`${packageName}@${version}`} className="muted">
              <Link className={styles.version} href={buildSearchHref({ packageName, version })}>
                <bdi>
                  {packageName} {version}
                </bdi>
              </Link>
              {verdict === 'exposed' &&
                !match?.isPresent &&
                ` ${t('overview.attacks.sinceRemoved')}`}
            </span>
          ))}
        </li>
      ))}
    </ul>
  );
}
