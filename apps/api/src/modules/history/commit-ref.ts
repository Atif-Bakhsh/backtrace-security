import type { RepositoryEntity } from '../repositories/entities/repository.entity';
import type { CommitEntity } from './entities/commit.entity';

export type CommitRef = {
  sha: string;
  shortSha: string;
  url: string | null;
  committedAt: string;
  authorName: string;
  subject: string;
  pullRequest: { number: number; url: string | null } | null;
};

export function toCommitRef(repository: RepositoryEntity, commit: CommitEntity): CommitRef {
  const { url } = repository;
  return {
    sha: commit.sha,
    shortSha: commit.sha.slice(0, 7),
    url: url && `${url}/commit/${commit.sha}`,
    committedAt: commit.committedAt.toISOString(),
    authorName: commit.authorName,
    subject: commit.subject,
    pullRequest: commit.pullRequestNumber
      ? { number: commit.pullRequestNumber, url: url && `${url}/pull/${commit.pullRequestNumber}` }
      : null,
  };
}
