import type { CommitRef } from '@/lib/api/types';
import { ExternalLink } from './ExternalLink';

/** Names the pull request when there is one, otherwise the commit. Sample data has no links. */
export function CommitLabel({ commit }: { commit: CommitRef }) {
  const { pullRequest, shortSha } = commit;
  const label = pullRequest ? `PR #${pullRequest.number}` : `commit ${shortSha}`;
  const url = pullRequest?.url ?? commit.url;

  return (
    <span className="mono">{url ? <ExternalLink href={url}>{label}</ExternalLink> : label}</span>
  );
}
