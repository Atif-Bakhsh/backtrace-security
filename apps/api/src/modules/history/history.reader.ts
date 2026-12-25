import {
  COMMIT_LOG_FORMAT,
  parseCommitLog,
  type LockfileChange,
  type LockfileCommit,
} from './git/commit-log.parser';
import type { GitClient } from './git/git-client';
import { isPullMerge, type MainLine } from './git/pull-merge';
import { ExposureTracker, type TrackedExposure } from './exposure/exposure-tracker';
import { parseLockfile, UnreadableLockfileError } from './lockfile/lockfile.parser';

export type HistoryLimits = { maxCommits: number; maxLockfileBytes: number };

/** Makes blobs available locally before they are read. Needed for partial clones. */
export type BlobFetcher = (blobIds: string[]) => Promise<void>;

export type ReadOptions = {
  /** Without it, every merge is assumed to have the default branch as its first parent. */
  mainLine?: MainLine | null;
  fetchBlobs?: BlobFetcher;
};

export type LockfileHistory = {
  /** Oldest first. */
  commits: LockfileCommit[];
  /** Every lockfile seen, including ones that were deleted later. */
  lockfilePaths: string[];
  presentLockfileCount: number;
  exposures: TrackedExposure[];
  snapshotCount: number;
  skippedSnapshotCount: number;
  isTruncated: boolean;
  latestSnapshotUnreadable: boolean;
};

const LOCKFILES = [':(glob)**/package-lock.json', ':(exclude,glob)**/node_modules/**'];
const LOCKFILE_PATH = /^(?!(?:.*\/)?node_modules\/)(?:.*\/)?package-lock\.json$/;

export class HistoryReader {
  constructor(
    private readonly git: GitClient,
    private readonly limits: HistoryLimits,
  ) {}

  async read(
    gitDir: string,
    head: string,
    { mainLine, fetchBlobs }: ReadOptions = {},
  ): Promise<LockfileHistory> {
    const { commits, isTruncated } = await this.readCommits(gitDir, head, mainLine);
    const blobIds = uniqueBlobIds(commits);
    if (blobIds.length > 0) await fetchBlobs?.(blobIds);
    const readable = await this.findReadableBlobs(gitDir, blobIds);
    const tracker = new ExposureTracker();
    let snapshotCount = 0;
    let skippedSnapshotCount = 0;

    const changes = commits.flatMap(({ sha, changes }) => {
      // A lockfile added while another is deleted was probably moved, along with its packages.
      const deletesOne = changes.some(({ blobId }) => !blobId);
      return changes.map((change) => ({
        sha,
        ...change,
        existedBefore: change.existedBefore || deletesOne,
      }));
    });
    const blobs = this.git.readBlobs(
      gitDir,
      changes.flatMap(({ blobId }) => (blobId && readable.has(blobId) ? [blobId] : [])),
    );

    try {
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
    } finally {
      // Stops git even when parsing fails half way.
      await blobs.return();
    }

    return {
      commits,
      lockfilePaths: [...new Set(changes.map(({ path }) => path))],
      exposures: tracker.results(),
      snapshotCount,
      skippedSnapshotCount,
      isTruncated,
      presentLockfileCount: tracker.presentLockfileCount,
      latestSnapshotUnreadable: tracker.endsInBlindSpot,
    };
  }

  private async readCommits(gitDir: string, head: string, mainLine?: MainLine | null) {
    const pullMerges = mainLine ? await this.findPullMerges(gitDir, head, mainLine) : null;
    const output = pullMerges?.size
      ? await this.logAcrossPullMerges(gitDir, head, pullMerges)
      : await this.logFirstParents(gitDir, head);
    const commits = parseCommitLog(output)
      .slice(0, this.limits.maxCommits + 1)
      .reverse();
    const [oldest] = commits;
    const isTruncated = commits.length > this.limits.maxCommits;
    if (oldest && isTruncated) oldest.changes = await this.listLockfiles(gitDir, oldest.sha);
    return { commits, isTruncated };
  }

  private logFirstParents(gitDir: string, head: string): Promise<string> {
    return this.git.run([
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
  }

  private async findPullMerges(
    gitDir: string,
    head: string,
    mainLine: MainLine,
  ): Promise<Set<string>> {
    const output = await this.git.run([
      '--git-dir',
      gitDir,
      'log',
      head,
      '--merges',
      '--format=%H %s',
    ]);
    const merges = output.split('\n').map((line) => line.split(/ (.*)/s));
    return new Set(
      merges.flatMap(([sha = '', subject = '']) => (isPullMerge(subject, mainLine) ? [sha] : [])),
    );
  }

  /** The same log, except that it continues with the second parent of a pull merge. */
  private async logAcrossPullMerges(
    gitDir: string,
    head: string,
    pullMerges: Set<string>,
  ): Promise<string> {
    const graph = await this.git.run(['--git-dir', gitDir, 'rev-list', '--parents', head]);
    const commits = graph.split('\n').map((line) => line.split(' '));
    const parentsOf = new Map(commits.map(([sha, ...parents]) => [sha, parents]));

    const comparisons: string[] = [];
    let sha = commits[0]?.[0];
    while (sha) {
      const previous: string | undefined = parentsOf.get(sha)?.[pullMerges.has(sha) ? 1 : 0];
      comparisons.push(previous ? `${sha} ${previous}\n` : `${sha}\n`);
      sha = previous;
    }
    return this.git.run(
      [
        '--git-dir',
        gitDir,
        '-c',
        'core.quotePath=false',
        'diff-tree',
        '--stdin',
        '--root',
        '-r',
        '--no-renames',
        '--raw',
        '--no-abbrev',
        `--format=${COMMIT_LOG_FORMAT}`,
        '--',
        ...LOCKFILES,
      ],
      comparisons.join(''),
    );
  }

  /**
   * Older history is not read, so the first commit has to describe every lockfile there is.
   * Otherwise one that has not changed since would go unnoticed.
   */
  private async listLockfiles(gitDir: string, sha: string): Promise<LockfileChange[]> {
    const output = await this.git.run(['--git-dir', gitDir, 'ls-tree', '-r', '-z', sha]);
    return output.split('\0').flatMap((line) => {
      const [, blobId, path] = /^\d+ blob ([0-9a-f]+)\t(.+)$/.exec(line) ?? [];
      if (!blobId || !path || !LOCKFILE_PATH.test(path)) return [];
      return [{ path, blobId, existedBefore: true }];
    });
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
