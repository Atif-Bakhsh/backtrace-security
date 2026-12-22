export type LockfileChange = {
  path: string;
  /** Null when the commit deleted the lockfile. */
  blobId: string | null;
  existedBefore: boolean;
};

export type LockfileCommit = {
  sha: string;
  committedAt: Date;
  authorName: string;
  subject: string;
  pullRequestNumber: number | null;
  changes: LockfileChange[];
};

const RECORD = '\x1e';
const FIELD = '\x1f';
const RAW_CHANGE = /^:\d+ \d+ ([0-9a-f]+) ([0-9a-f]+) [A-Z]\d*\t(.+)$/;
const NO_BLOB = /^0+$/;

export const COMMIT_LOG_FORMAT = '%x1e%H%x1f%cI%x1f%an%x1f%s';

/** Parses `git log --raw` output written with COMMIT_LOG_FORMAT. */
export function parseCommitLog(output: string): LockfileCommit[] {
  return output.split(RECORD).slice(1).map(parseCommit);
}

function parseCommit(record: string): LockfileCommit {
  const [header = '', ...lines] = record.split('\n');
  const [sha = '', committedAt = '', authorName = '', subject = ''] = header.split(FIELD);

  return {
    sha,
    committedAt: new Date(committedAt),
    authorName,
    subject,
    pullRequestNumber: pullRequestNumberIn(subject),
    changes: lines.flatMap(parseChange),
  };
}

function parseChange(line: string): LockfileChange[] {
  const [, before, after, path] = RAW_CHANGE.exec(line) ?? [];
  if (!before || !after || !path) return [];
  return [
    { path, blobId: NO_BLOB.test(after) ? null : after, existedBefore: !NO_BLOB.test(before) },
  ];
}

/** Reads the number GitHub writes into merge and squash commit subjects. */
export function pullRequestNumberIn(subject: string): number | null {
  const match = /^Merge pull request #(\d+) /.exec(subject) ?? /\(#(\d+)\)$/.exec(subject);
  return match ? Number(match[1]) : null;
}
