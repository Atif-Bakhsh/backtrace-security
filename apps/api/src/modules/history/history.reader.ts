import { COMMIT_LOG_FORMAT, parseCommitLog, type LockfileCommit } from './git/commit-log.parser';
import type { GitClient } from './git/git-client';
import { ExposureTracker, type TrackedExposure } from './exposure/exposure-tracker';
import { parseLockfile, UnreadableLockfileError } from './lockfile/lockfile.parser';

export type HistoryLimits = { maxCommits: number; maxLockfileBytes: number };

/** Makes blobs available locally before they are read. Needed for partial clones. */
export type BlobFetcher = (blobIds: string[]) => Promise<void>;

export type LockfileHistory = {
  /** Oldest first. */
  commits: LockfileCommit[];
  lockfilePaths: string[];
  exposures: TrackedExposure[];
  snapshotCount: number;
  skippedSnapshotCount: number;
  isTruncated: boolean;
};

const LOCKFILES = [':(glob)**/package-lock.json', ':(exclude,glob)**/node_modules/**'];

export class HistoryReader {
  constructor(
    private readonly git: GitClient,
    private readonly limits: HistoryLimits,
  ) {}

  async read(gitDir: string, head: string, fetchBlobs?: BlobFetcher): Promise<LockfileHistory> {
    const { commits, isTruncated } = await this.readCommits(gitDir, head);
    const blobIds = uniqueBlobIds(commits);
    if (blobIds.length > 0) await fetchBlobs?.(blobIds);
    const readable = await this.findReadableBlobs(gitDir, blobIds);
    const tracker = new ExposureTracker();
    let snapshotCount = 0;
    let skippedSnapshotCount = 0;

    const changes = commits.flatMap(({ sha, changes }) =>
      changes.map((change) => ({ sha, ...change })),
    );
    const blobs = this.git.readBlobs(
      gitDir,
      changes.flatMap(({ blobId }) => (blobId && readable.has(blobId) ? [blobId] : [])),
    );

    for (const { sha, path, blobId, existedBefore } of changes) {
      if (!blobId) {
        tracker.recordDeletion(path, sha);
        continue;
      }
      snapshotCount++;
      const content = readable.has(blobId) ? (await blobs.next()).value : undefined;
      const lockfile = typeof content === 'string' ? tryParse(content) : null;
      if (lockfile) {
        tracker.recordSnapshot(path, sha, lockfile, existedBefore);
      } else {
        tracker.recordUnreadable(path, existedBefore);
        skippedSnapshotCount++;
      }
    }

    return {
      commits,
      lockfilePaths: [...new Set(changes.map(({ path }) => path))],
      exposures: tracker.results(),
      snapshotCount,
      skippedSnapshotCount,
      isTruncated,
    };
  }

  private async readCommits(gitDir: string, head: string) {
    const output = await this.git.run([
      '--git-dir',
      gitDir,
      '-c',
      'core.quotePath=false',
      'log',
      head,
      `--max-count=${this.limits.maxCommits + 1}`,
      // Follow the default branch only, and compare merges with what was there before them.
      '--first-parent',
      '--diff-merges=first-parent',
      '--no-renames',
      '--raw',
      '--no-abbrev',
      `--format=${COMMIT_LOG_FORMAT}`,
      '--',
      ...LOCKFILES,
    ]);
    const newestFirst = parseCommitLog(output);
    return {
      commits: newestFirst.slice(0, this.limits.maxCommits).reverse(),
      isTruncated: newestFirst.length > this.limits.maxCommits,
    };
  }

  private async findReadableBlobs(gitDir: string, blobIds: string[]): Promise<Set<string>> {
    const output = await this.git.run(
      ['--git-dir', gitDir, 'cat-file', '--batch-check=%(objectname) %(objectsize)'],
      blobIds.map((id) => `${id}\n`).join(''),
    );
    const readable = output
      .split('\n')
      .map((line) => line.split(' '))
      .filter(([, size]) => Number(size) <= this.limits.maxLockfileBytes);
    return new Set(readable.map(([id = '']) => id));
  }
}

function uniqueBlobIds(commits: LockfileCommit[]): string[] {
  const blobIds = commits.flatMap(({ changes }) => changes.flatMap(({ blobId }) => blobId ?? []));
  return [...new Set(blobIds)];
}

function tryParse(content: string) {
  try {
    return parseLockfile(content);
  } catch (error) {
    if (error instanceof UnreadableLockfileError) return null;
    throw error;
  }
}
