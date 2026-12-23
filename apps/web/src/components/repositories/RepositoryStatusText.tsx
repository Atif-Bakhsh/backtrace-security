import { StatusText } from '@/components/ui/StatusText';
import { useCopy } from '@/i18n/copy';
import type { Repository } from '@/lib/api/types';
import { isInProgress } from '@/lib/repository';

export function RepositoryStatusText({ repository }: { repository: Repository }) {
  const { t } = useCopy();
  return (
    <StatusText tone={isInProgress(repository) ? 'pending' : 'neutral'}>
      {t(`repositories.status.${repository.status}`)}
    </StatusText>
  );
}
