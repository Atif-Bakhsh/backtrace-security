import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { demoGitDir } from '../../modules/history/git/git-workspace';
import type { DemoStory } from './demo-stories';

/** Creates a real git repository, so sample data takes the same path as any other project. */
export function writeDemoRepository(dataDir: string, { name, commits }: DemoStory): void {
  const directory = dirname(demoGitDir(dataDir, name));
  rmSync(directory, { recursive: true, force: true });
  mkdirSync(directory, { recursive: true });

  const git = (args: string[], environment: NodeJS.ProcessEnv = {}) =>
    execFileSync('git', args, {
      cwd: directory,
      env: { PATH: process.env.PATH, GIT_CONFIG_GLOBAL: '/dev/null', ...environment },
    });

  git(['init', '--quiet', '--initial-branch=main']);
  for (const { at, author, subject, lockfile } of commits) {
    writeFileSync(join(directory, 'package-lock.json'), lockfile);
    git(['add', 'package-lock.json']);
    git(['commit', '--quiet', '--message', subject], {
      GIT_AUTHOR_NAME: author,
      GIT_COMMITTER_NAME: author,
      GIT_AUTHOR_EMAIL: 'demo@example.test',
      GIT_COMMITTER_EMAIL: 'demo@example.test',
      GIT_AUTHOR_DATE: at,
      GIT_COMMITTER_DATE: at,
    });
  }
}
