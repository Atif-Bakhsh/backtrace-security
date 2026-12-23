import type { ReactNode } from 'react';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { StatusText } from '@/components/ui/StatusText';
import table from '@/components/ui/Table.module.css';
import { useCopy } from '@/i18n/copy';
import { Link } from '@/i18n/navigation';
import type { Finding, FindingsQuery } from '@/lib/api/types';
import { buildAlertsHref, getNextOrder, type OrderField } from '@/lib/findings';
import { formatDate } from '@/lib/format';
import { buildSearchHref } from '@/lib/query';
import { SeverityLabel } from './SeverityLabel';
import styles from './FindingsTable.module.css';

type SortableHeaderProps = {
  field: OrderField;
  query: FindingsQuery;
  className?: string;
  children: ReactNode;
};

function SortableHeader({ field, query, className, children }: SortableHeaderProps) {
  const isActive = query.orderBy === field;
  const direction = query.order === 'asc' ? 'ascending' : 'descending';
  const href = buildAlertsHref(query, { orderBy: field, order: getNextOrder(query, field) });
  return (
    <th scope="col" className={className} aria-sort={isActive ? direction : undefined}>
      <Link className={styles.sort} href={href} scroll={false}>
        {children}
      </Link>
    </th>
  );
}

function FindingStatusText({ finding }: { finding: Finding }) {
  const { t } = useCopy();
  return (
    <StatusText tone={finding.status === 'open' ? 'present' : 'resolved'}>
      {t(`alerts.status.${finding.status}`)}
    </StatusText>
  );
}

function FindingRow({ finding }: { finding: Finding }) {
  const { t, locale } = useCopy();
  const { packageName, version, advisory, repository, fixedVersion } = finding;
  return (
    <tr>
      <td>
        <Link className={styles.package} href={buildSearchHref({ packageName, version })}>
          <bdi>
            {packageName} {version}
          </bdi>
        </Link>
        <p className={styles.summary}>
          {advisory.isMalware && (
            <strong className={styles.malware}>{t('alerts.table.malware')} </strong>
          )}
          <bdi lang="en">{advisory.summary}</bdi>
        </p>
        <p className={styles.advisory}>
          <ExternalLink href={advisory.url}>
            <bdi>{advisory.id}</bdi>
          </ExternalLink>
          <span>
            {fixedVersion
              ? t.rich('alerts.table.fixedIn', {
                  fixedVersion,
                  version: (chunks: ReactNode) => <bdi>{chunks}</bdi>,
                })
              : t('alerts.table.noFix')}
          </span>
        </p>
        <p className={table.narrowOnly}>
          <bdi className="mono">{repository.fullName}</bdi>
        </p>
      </td>
      <td>
        <SeverityLabel severity={advisory.severity} />
        <span className={table.narrowOnly}>
          <FindingStatusText finding={finding} />
        </span>
      </td>
      <td className={table.wideOnly}>
        <bdi className="mono">{repository.fullName}</bdi>
      </td>
      <td className={table.wideOnly}>
        <span className="mono">{formatDate(finding.firstDetectedAt, locale)}</span>
      </td>
      <td className={table.wideOnly}>
        <FindingStatusText finding={finding} />
      </td>
    </tr>
  );
}

type FindingsTableProps = { findings: Finding[]; query: FindingsQuery };

export function FindingsTable({ findings, query }: FindingsTableProps) {
  const { t } = useCopy();
  return (
    <table className={table.table}>
      <caption className="visuallyHidden">{t('alerts.table.caption')}</caption>
      <thead>
        <tr>
          <SortableHeader field="packageName" query={query}>
            {t('alerts.table.package')}
          </SortableHeader>
          <SortableHeader field="severity" query={query}>
            {t('alerts.table.severity')}
          </SortableHeader>
          <th scope="col" className={table.wideOnly}>
            {t('alerts.table.repository')}
          </th>
          <SortableHeader field="firstDetectedAt" query={query} className={table.wideOnly}>
            {t('alerts.table.firstDetected')}
          </SortableHeader>
          <th scope="col" className={table.wideOnly}>
            {t('alerts.table.status')}
          </th>
        </tr>
      </thead>
      <tbody>
        {findings.map((finding) => (
          <FindingRow key={finding.id} finding={finding} />
        ))}
      </tbody>
    </table>
  );
}
