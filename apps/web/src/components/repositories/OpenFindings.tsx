import { StatusText } from '@/components/ui/StatusText';
import type { Repository } from '@/lib/api/types';

export function OpenFindings({ repository }: { repository: Repository }) {
  const { openFindingCount, lastScannedAt } = repository;
  if (openFindingCount > 0) return <StatusText tone="present">{openFindingCount} open</StatusText>;
  return lastScannedAt ? 'None open' : 'Not scanned';
}
