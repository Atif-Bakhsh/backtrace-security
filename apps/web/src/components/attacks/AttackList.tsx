import { ExternalLink } from '@/components/ui/ExternalLink';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { Coverage, KnownAttack } from '@/lib/api/types';
import { formatDate } from '@/lib/format';
import { isComplete } from '@/lib/incident';
import { groupByVersion, type VersionMatch } from '@/lib/overview';
import { buildSearchHref } from '@/lib/query';
import { AttackOutcome } from './AttackOutcome';
import styles from './AttackList.module.css';

type MatchItemProps = { match: VersionMatch; isStillPresent: boolean };

function MatchItem({ match, isStillPresent }: MatchItemProps) {
  const { t } = useCopy();
  return (
    <li className={styles.match}>
      <Link className={styles.link} href={buildSearchHref(match)}>
        <bdi>
          {match.packageName} {match.version}
        </bdi>
      </Link>
      {match.repositories.map(({ id, fullName, isPresent }) => (
        <span key={id} className="muted">
          <Link className={styles.link} href={`/repositories/${id}`}>
            <bdi>{fullName}</bdi>
          </Link>
          {isStillPresent && !isPresent && ` ${t('overview.attacks.sinceRemoved')}`}
        </span>
      ))}
    </li>
  );
}

function AttackRow({ attack, isCertain }: { attack: KnownAttack; isCertain: boolean }) {
  const { t, locale } = useCopy();
  const matches = groupByVersion(attack.exposures);
  const [firstMatch] = matches;
  const name = t(`attacks.${attack.id}.name`);

  return (
    <li className={styles.attack}>
      <time className={styles.date} dateTime={attack.occurredOn}>
        {formatDate(attack.occurredOn, locale)}
      </time>
      <div className={styles.what}>
        <h3 className={styles.name}>
          {firstMatch ? (
            <Link className={styles.link} href={buildSearchHref(firstMatch)}>
              {name}
            </Link>
          ) : (
            <ExternalLink href={attack.advisoryUrl}>{name}</ExternalLink>
          )}
        </h3>
        <p className="muted">{t(`attacks.${attack.id}.story`)}</p>
      </div>
      <div className={styles.outcome}>
        <AttackOutcome verdict={attack.verdict} isCertain={isCertain} />
        {matches.length > 0 && (
          <ul className={styles.matches}>
            {matches.map((match) => (
              <MatchItem
                key={`${match.packageName}@${match.version}`}
                match={match}
                isStillPresent={attack.verdict === 'exposed'}
              />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

type AttackListProps = { attacks: KnownAttack[]; coverage: Coverage };

export function AttackList({ attacks, coverage }: AttackListProps) {
  return (
    <ul>
      {attacks.map((attack) => (
        <AttackRow key={attack.id} attack={attack} isCertain={isComplete(coverage)} />
      ))}
    </ul>
  );
}
