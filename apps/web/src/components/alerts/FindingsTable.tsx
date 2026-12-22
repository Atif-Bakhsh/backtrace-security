import type { ReactNode } from 'react';
import Link from 'next/link';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { StatusText } from '@/components/ui/StatusText';
import table from '@/components/ui/Table.module.css';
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
  if (finding.status === 'open') return <StatusText tone="present">Open</StatusText>;
  return <StatusText tone="resolved">Resolved</StatusText>;
}

function FindingRow({ finding }: { finding: Finding }) {
  const { packageName, version, advisory, repository, fixedVersion } = finding;
  return (
    <tr>
      <td>
        <Link className={styles.package} href={buildSearchHref({ packageName, version })}>
          {packageName} {version}
        </Link>
        <p className={styles.summary}>
          {advisory.isMalware && <strong className={styles.malware}>Malware. </strong>}
          {advisory.summary}
        </p>
        <p className={styles.advisory}>
          <ExternalLink href={advisory.url}>{advisory.id}</ExternalLink>
          <span>{fixedVersion ? `Fixed in ${fixedVersion}` : 'No fixed version listed'}</span>
        </p>
        <p className={`${table.narrowOnly} mono`}>{repository.fullName}</p>
      </td>
      <td>
        <SeverityLabel severity={advisory.severity} />
        <span className={table.narrowOnly}>
          <FindingStatusText finding={finding} />
        </span>
      </td>
      <td className={table.wideOnly}>
        <span className="mono">{repository.fullName}</span>
      </td>
      <td className={table.wideOnly}>
        <span className="mono">{formatDate(finding.firstDetectedAt)}</span>
      </td>
      <td className={table.wideOnly}>
        <FindingStatusText finding={finding} />
      </td>
    </tr>
  );
}

type FindingsTableProps = { findings: Finding[]; query: FindingsQuery };

export function FindingsTable({ findings, query }: FindingsTableProps) {
  return (
    <table className={table.table}>
      <caption className="visuallyHidden">
        Findings. Each package links to its timeline in search.
      </caption>
      <thead>
        <tr>
          <SortableHeader field="packageName" query={query}>
            Package
          </SortableHeader>
          <SortableHeader field="severity" query={query}>
            Severity
          </SortableHeader>
          <th scope="col" className={table.wideOnly}>
            Repository
          </th>
          <SortableHeader field="firstDetectedAt" query={query} className={table.wideOnly}>
            First detected
          </SortableHeader>
          <th scope="col" className={table.wideOnly}>
            Status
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
