import { StatusText } from '@/components/ui/StatusText';
import type { Repository } from '@/lib/api/types';
import { isInProgress, REPOSITORY_STATUS_LABELS } from '@/lib/repository';

export function RepositoryStatusText({ repository }: { repository: Repository }) {
  return (
    <StatusText tone={isInProgress(repository) ? 'pending' : 'neutral'}>
      {REPOSITORY_STATUS_LABELS[repository.status]}
    </StatusText>
  );
}
