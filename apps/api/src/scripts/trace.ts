import { GitClient } from '../modules/history/git/git-client';
import { HistoryReader } from '../modules/history/history.reader';

/**
 * The engine on its own, without a database or server:
 *   pnpm trace <path to a local git repository> <package> [version]
 */
async function trace([directory, packageName, version]: string[]): Promise<void> {
  if (!directory || !packageName) {
    throw new Error('Usage: pnpm trace <path to a git repository> <package> [version]');
  }
  const git = new GitClient(120_000);
  const gitDir = (await git.run(['-C', directory, 'rev-parse', '--absolute-git-dir'])).trim();
  const reader = new HistoryReader(git, { maxCommits: 10_000, maxLockfileBytes: 100_000_000 });
  const ask = async (...args: string[]) =>
    (await git.run(['--git-dir', gitDir, ...args]).catch(() => '')).trim();
  const branch = await ask('rev-parse', '--abbrev-ref', 'HEAD');
  const remote = await ask('config', '--get', 'remote.origin.url');
  const fullName = /([^/:]+\/[^/]+?)(?:\.git)?\/?$/.exec(remote)?.[1] ?? '';
  const { commits, exposures, snapshotCount } = await reader.read(gitDir, 'HEAD', {
    mainLine: { branch, fullName },
  });
  const commitsBySha = new Map(commits.map((commit) => [commit.sha, commit]));
  const describe = (sha: string) => {
    const commit = commitsBySha.get(sha);
    return `${commit?.committedAt.toISOString()} ${sha.slice(0, 7)} ${commit?.subject}`;
  };

  const matches = exposures.filter(
    (exposure) =>
      exposure.packageName === packageName && (!version || exposure.version === version),
  );
  console.log(`Read ${snapshotCount} lockfile snapshots. ${matches.length} matching stays.`);
  for (const match of matches) {
    console.log(`\n${match.packageName}@${match.version} in ${match.lockfilePath}`);
    console.log(
      `  ${match.introducedOnOrBefore ? 'on or before' : 'added'} ${describe(match.introducedBy)}`,
    );
    console.log(match.removedBy ? `  removed ${describe(match.removedBy)}` : '  still present');
  }
}

trace(process.argv.slice(2)).catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
