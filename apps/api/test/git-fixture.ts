import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

type CommitOptions = { at: string; message: string; author?: string };

/** A throwaway git repository for tests. */
export class GitFixture {
  readonly gitDir: string;

  constructor(readonly directory = mkdtempSync(join(tmpdir(), 'backtrace-'))) {
    mkdirSync(directory, { recursive: true });
    this.gitDir = join(directory, '.git');
    this.git(['init', '--quiet', '--initial-branch=main']);
  }

  write(path: string, content: string): this {
    const file = join(this.directory, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    return this;
  }

  /** A version 3 lockfile whose packages are all direct dependencies. */
  lock(packages: Record<string, string>, path = 'package-lock.json'): this {
    const installed = Object.fromEntries(
      Object.entries(packages).map(([name, version]) => [`node_modules/${name}`, { version }]),
    );
    return this.write(
      path,
      JSON.stringify({
        lockfileVersion: 3,
        packages: { '': { dependencies: packages }, ...installed },
      }),
    );
  }

  remove(path: string): this {
    rmSync(join(this.directory, path));
    return this;
  }

  commit({ at, message, author = 'Test Author' }: CommitOptions): string {
    this.git(['add', '--all']);
    this.git(['commit', '--quiet', '--allow-empty', '-m', message], at, author);
    return this.head();
  }

  branch(name: string): this {
    this.git(['switch', '--quiet', '--create', name]);
    return this;
  }

  /** Points a branch at another commit and switches to it. */
  moveTo(branch: string, sha: string): this {
    this.git(['switch', '--quiet', '--force-create', branch, sha]);
    return this;
  }

  merge(branch: string, { at, message }: CommitOptions): string {
    this.git(['switch', '--quiet', 'main']);
    this.git(['merge', '--quiet', '--no-ff', branch, '-m', message], at);
    return this.head();
  }

  /** Behaves like GitHub: lets clients leave out file contents and ask for them later. */
  allowPartialClones(): this {
    this.git(['config', 'uploadpack.allowFilter', 'true']);
    this.git(['config', 'uploadpack.allowAnySHA1InWant', 'true']);
    return this;
  }

  head(): string {
    return this.git(['rev-parse', 'HEAD']).trim();
  }

  destroy(): void {
    rmSync(this.directory, { recursive: true, force: true });
  }

  private git(args: string[], at = '2025-01-01T00:00:00Z', author = 'Test Author'): string {
    return execFileSync('git', args, {
      cwd: this.directory,
      encoding: 'utf8',
      env: {
        PATH: process.env.PATH,
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_AUTHOR_NAME: author,
        GIT_AUTHOR_EMAIL: 'author@example.test',
        GIT_COMMITTER_NAME: author,
        GIT_COMMITTER_EMAIL: 'author@example.test',
        GIT_AUTHOR_DATE: at,
        GIT_COMMITTER_DATE: at,
      },
    });
  }
}
