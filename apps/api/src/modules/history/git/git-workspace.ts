import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { RepositoryEntity } from '../../repositories/entities/repository.entity';
import { GitCommandError, type GitClient } from './git-client';

export type RemoteHead = { sha: string; branch: string | null };

/** Keeps a small local copy of each repository: commits and folders, plus lockfiles only. */
export class GitWorkspace {
  constructor(
    private readonly git: GitClient,
    private readonly dataDir: string,
  ) {}

  gitDirOf(repository: RepositoryEntity): string {
    return repository.source === 'demo'
      ? demoGitDir(this.dataDir, repository.name)
      : join(this.dataDir, 'github', `${repository.id}.git`);
  }

  async readHead(repository: RepositoryEntity): Promise<RemoteHead> {
    const location = repository.url ?? this.gitDirOf(repository);
    const output = await this.git.run(['ls-remote', '--symref', '--', location, 'HEAD']);
    const sha = /^([0-9a-f]{40,64})\tHEAD$/m.exec(output)?.[1];
    if (!sha) throw new GitCommandError(`${repository.fullName} has no commits`);
    return { sha, branch: /^ref: refs\/heads\/(\S+)\tHEAD$/m.exec(output)?.[1] ?? null };
  }

  async update(repository: RepositoryEntity, sha: string): Promise<void> {
    if (!repository.url) return;
    const gitDir = this.gitDirOf(repository);
    if (!existsSync(gitDir)) await this.clone(repository.url, gitDir);
    await this.git.run([
      '--git-dir',
      gitDir,
      'fetch',
      '--quiet',
      '--no-tags',
      '--filter=blob:none',
      'origin',
      `+${sha}:refs/backtrace/head`,
    ]);
  }

  async remove(repository: RepositoryEntity): Promise<void> {
    const gitDir = this.gitDirOf(repository);
    // A sample repository has a working folder around its .git.
    const directory = repository.source === 'demo' ? dirname(gitDir) : gitDir;
    await rm(directory, { recursive: true, force: true });
  }

  /** Asks for all missing blobs in one request. Git would otherwise fetch them one by one. */
  async fetchBlobs(gitDir: string, blobIds: string[]): Promise<void> {
    const local = await this.listObjects(gitDir);
    const missing = blobIds.filter((id) => !local.has(id));
    if (missing.length === 0) return;
    await this.git.run(
      [
        '--git-dir',
        gitDir,
        '-c',
        'fetch.negotiationAlgorithm=noop',
        'fetch',
        '--quiet',
        '--no-tags',
        '--no-write-fetch-head',
        '--recurse-submodules=no',
        '--filter=blob:none',
        '--stdin',
        'origin',
      ],
      missing.map((id) => `${id}\n`).join(''),
    );
  }

  private async listObjects(gitDir: string): Promise<Set<string>> {
    // Asking about one missing object makes git download it. Listing everything does not.
    const output = await this.git.run([
      '--git-dir',
      gitDir,
      'cat-file',
      '--batch-all-objects',
      '--unordered',
      '--batch-check=%(objectname)',
    ]);
    return new Set(output.split('\n'));
  }

  private async clone(url: string, gitDir: string): Promise<void> {
    await mkdir(dirname(gitDir), { recursive: true });
    // Clone beside the target and rename, so an interrupted clone is never mistaken for a good one.
    const temporary = await mkdtemp(`${gitDir}-`);
    try {
      await this.git.run([
        'clone',
        '--quiet',
        '--bare',
        '--filter=blob:none',
        '--single-branch',
        '--no-tags',
        '--',
        url,
        temporary,
      ]);
      await rename(temporary, gitDir);
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
  }
}

export function demoGitDir(dataDir: string, name: string): string {
  return join(dataDir, 'demo', name, '.git');
}
