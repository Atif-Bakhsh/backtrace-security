import { useTranslations } from 'next-intl';
import type { CommitRef } from '@/lib/api/types';
import { ExternalLink } from './ExternalLink';

/** Names the pull request when there is one, otherwise the commit. Sample data has no links. */
export function CommitLabel({ commit }: { commit: CommitRef }) {
  const t = useTranslations('common.commit');
  const { pullRequest, shortSha } = commit;
  const label = pullRequest
    ? t('pullRequest', { number: String(pullRequest.number) })
    : t('commit', { sha: shortSha });
  const url = pullRequest?.url ?? commit.url;

  return (
    <span className="mono" dir="ltr">
      {url ? <ExternalLink href={url}>{label}</ExternalLink> : label}
    </span>
  );
}
