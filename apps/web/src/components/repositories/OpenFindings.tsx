import { StatusText } from '@/components/ui/StatusText';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import { formatNumber } from '@/lib/format';
import styles from './OpenFindings.module.css';

type OpenFindingsProps = { repositoryId: string; count: number; lastScannedAt: string | null };

export function OpenFindings({ repositoryId, count, lastScannedAt }: OpenFindingsProps) {
  const { t } = useCopy();
  if (count === 0) return t(`repositories.findings.${lastScannedAt ? 'none' : 'notScanned'}`);
  return (
    <Link className={styles.link} href={`/alerts?repositoryId=${repositoryId}`}>
      <StatusText tone="present">
        {t('repositories.findings.open', { n: formatNumber(count) })}
      </StatusText>
    </Link>
  );
}
