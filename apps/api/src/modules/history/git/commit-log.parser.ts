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

const SEPARATOR = '\0';
const FIELDS_PER_COMMIT = 5;
const RAW_CHANGE = /^:\d+ \d+ ([0-9a-f]+) ([0-9a-f]+) [A-Z]\d*\t(.+)$/;
const NO_BLOB = /^0+$/;

/** Separated by NUL, the one character a commit cannot contain, so no message can forge a record. */
export const COMMIT_LOG_FORMAT = '%x00%H%x00%ct%x00%an%x00%s%x00';

/** Parses `git log --raw` output written with COMMIT_LOG_FORMAT. */
export function parseCommitLog(output: string): LockfileCommit[] {
  const fields = output.split(SEPARATOR).slice(1);
  const commits: LockfileCommit[] = [];
  for (let start = 0; start < fields.length; start += FIELDS_PER_COMMIT) {
    const [sha = '', committedAt, authorName = '', subject = '', rawChanges = ''] = fields.slice(
      start,
      start + FIELDS_PER_COMMIT,
    );
    commits.push({
      sha,
      committedAt: new Date(Number(committedAt) * 1000),
      authorName,
      subject,
      pullRequestNumber: pullRequestNumberIn(subject),
      changes: rawChanges.split('\n').flatMap(parseChange),
    });
  }
  return commits;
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
  const match = /^Merge pull request #(\d{1,9}) /.exec(subject) ?? /\(#(\d{1,9})\)$/.exec(subject);
  return match ? Number(match[1]) : null;
}
