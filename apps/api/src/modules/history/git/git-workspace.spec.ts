import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GitFixture } from '../../../../test/git-fixture';
import type { RepositoryEntity } from '../../repositories/entities/repository.entity';
import { HistoryReader } from '../history.reader';
import { GitClient } from './git-client';
import { GitWorkspace } from './git-workspace';

describe('GitWorkspace', () => {
  const git = new GitClient(10_000);
  const dataDir = mkdtempSync(join(tmpdir(), 'backtrace-data-'));
  const workspace = new GitWorkspace(git, dataDir);
  const remote = new GitFixture().allowPartialClones();
  const repository = {
    id: 'remote',
    source: 'github',
    url: `file://${remote.directory}`,
  } as RepositoryEntity;

  afterAll(() => {
    remote.destroy();
    rmSync(dataDir, { recursive: true, force: true });
  });

  async function readRemote() {
    const head = await workspace.readHead(repository);
    await workspace.update(repository, head.sha);
    const gitDir = workspace.gitDirOf(repository);
    const reader = new HistoryReader(git, { maxCommits: 100, maxLockfileBytes: 1_000_000 });
    const history = await reader.read(gitDir, head.sha, {
      fetchBlobs: (ids) => workspace.fetchBlobs(gitDir, ids),
    });
    return { head, history };
  }

  it('reads a remote repository, then picks up new commits', async () => {
    remote
      .write('large-file.txt', 'not needed')
      .lock({ a: '1.0.0' })
      .commit({ at: '2025-01-01T00:00:00Z', message: 'First' });
    const first = await readRemote();
    expect(first.head.branch).toBe('main');
    expect(first.history.exposures).toHaveLength(1);

    remote.lock({ a: '2.0.0' }).commit({ at: '2025-01-02T00:00:00Z', message: 'Second' });
    const second = await readRemote();
    expect(second.history.exposures.map(({ version }) => version)).toEqual(['1.0.0', '2.0.0']);
  });

  it('does not download anything twice', async () => {
    const countPacked = async () => {
      const stats = await git.run([
        '--git-dir',
        workspace.gitDirOf(repository),
        'count-objects',
        '-v',
      ]);
      return Number(/in-pack: (\d+)/.exec(stats)?.[1]) + Number(/^count: (\d+)/m.exec(stats)?.[1]);
    };
    const before = await countPacked();
    await readRemote();
    expect(await countPacked()).toBe(before);

    remote.lock({ a: '3.0.0' }).commit({ at: '2025-01-03T00:00:00Z', message: 'Third' });
    await readRemote();
    // One commit, one folder, one lockfile.
    expect(await countPacked()).toBe(before + 3);
  });

  it('downloads lockfiles only', async () => {
    const objects = await git.run([
      '--git-dir',
      workspace.gitDirOf(repository),
      'cat-file',
      '--batch-all-objects',
      '--batch-check=%(objecttype)',
    ]);
    expect(objects.split('\n').filter((type) => type === 'blob')).toHaveLength(3);
  });

  it('reports a repository it cannot read', async () => {
    const missing = { ...repository, url: 'file:///does/not/exist' } as RepositoryEntity;
    await expect(workspace.readHead(missing)).rejects.toThrow();
  });
});
