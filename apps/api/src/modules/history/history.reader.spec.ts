import { GitFixture } from '../../../test/git-fixture';
import { GitClient } from './git/git-client';
import { HistoryReader, type HistoryLimits } from './history.reader';

const LIMITS: HistoryLimits = { maxCommits: 100, maxLockfileBytes: 1_000_000 };

describe('HistoryReader', () => {
  let repository: GitFixture;

  beforeEach(() => (repository = new GitFixture()));
  afterEach(() => repository.destroy());

  const read = (limits: Partial<HistoryLimits> = {}) =>
    new HistoryReader(new GitClient(10_000), { ...LIMITS, ...limits }).read(
      repository.gitDir,
      'HEAD',
    );
  const at = (day: number) => ({ at: `2025-09-0${day}T00:00:00Z`, message: `Day ${day}` });

  it('records each stay of a package, including a return', async () => {
    const first = repository.lock({ debug: '4.4.1' }).commit(at(1));
    const second = repository.lock({ debug: '4.4.2' }).commit(at(2));
    const third = repository.lock({ debug: '4.4.1' }).commit(at(3));

    const { exposures, snapshotCount, isTruncated } = await read();

    expect(snapshotCount).toBe(3);
    expect(isTruncated).toBe(false);
    expect(exposures.map((e) => [e.version, e.introducedBy, e.removedBy])).toEqual([
      ['4.4.1', first, second],
      ['4.4.2', second, third],
      ['4.4.1', third, null],
    ]);
  });

  it('dates a change from the merge that brought it to the default branch', async () => {
    repository.lock({ a: '1.0.0' }).commit(at(1));
    repository.branch('update').lock({ a: '2.0.0' }).commit(at(2));
    const merge = repository.merge('update', {
      at: '2025-09-05T00:00:00Z',
      message: 'Merge pull request #9 from acme/update',
    });

    const { commits, exposures } = await read();

    expect(exposures.find(({ version }) => version === '2.0.0')?.introducedBy).toBe(merge);
    expect(commits.at(-1)?.pullRequestNumber).toBe(9);
  });

  it('tracks lockfiles separately and ends exposures when one is deleted', async () => {
    repository
      .lock({ a: '1.0.0' })
      .lock({ a: '1.0.0' }, 'apps/web/package-lock.json')
      .commit(at(1));
    const removal = repository.remove('apps/web/package-lock.json').commit(at(2));

    const { exposures, lockfilePaths, presentLockfileCount } = await read();

    expect(presentLockfileCount).toBe(1);
    expect(lockfilePaths.sort()).toEqual(['apps/web/package-lock.json', 'package-lock.json']);
    expect(exposures.find((e) => e.lockfilePath === 'package-lock.json')?.removedBy).toBeNull();
    expect(exposures.find((e) => e.lockfilePath !== 'package-lock.json')?.removedBy).toBe(removal);
  });

  it('keeps the last known state across an unreadable lockfile', async () => {
    const first = repository.lock({ a: '1.0.0' }).commit(at(1));
    repository.write('package-lock.json', '<<<<<<< HEAD').commit(at(2));
    const third = repository.lock({ a: '1.0.0', b: '1.0.0' }).commit(at(3));

    const { exposures, skippedSnapshotCount } = await read();

    expect(skippedSnapshotCount).toBe(1);
    expect(exposures).toEqual([
      expect.objectContaining({ packageName: 'a', introducedBy: first, removedBy: null }),
      expect.objectContaining({
        packageName: 'b',
        introducedBy: third,
        introducedOnOrBefore: true,
      }),
    ]);
  });

  it('describes every lockfile at the point where older history was cut off', async () => {
    repository.lock({ quiet: '1.0.0' }, 'old/package-lock.json').commit(at(1));
    repository.lock({ a: '1.0.0' }).commit(at(2));
    const oldest = repository.lock({ a: '1.0.0', b: '1.0.0' }).commit(at(3));
    repository.lock({ a: '1.0.0', b: '1.0.0', c: '1.0.0' }).commit(at(4));

    const { exposures, isTruncated } = await read({ maxCommits: 1 });

    expect(isTruncated).toBe(true);
    const found = exposures.map((e) => [e.packageName, e.introducedOnOrBefore, e.introducedBy]);
    expect(found.slice(0, 3)).toEqual([
      ['quiet', true, oldest],
      ['a', true, oldest],
      ['b', true, oldest],
    ]);
    expect(found[3]?.slice(0, 2)).toEqual(['c', false]);
  });

  it('does not claim an exact removal date after an unreadable lockfile', async () => {
    repository.lock({ a: '1.0.0', b: '1.0.0' }).commit(at(1));
    repository.write('package-lock.json', 'broken').commit(at(2));
    expect((await read()).latestSnapshotUnreadable).toBe(true);

    repository.lock({ b: '1.0.0' }).commit(at(3));
    const { exposures, latestSnapshotUnreadable } = await read();
    expect(latestSnapshotUnreadable).toBe(false);
    expect(exposures.map((e) => [e.packageName, e.removedOnOrBefore])).toEqual([
      ['a', true],
      ['b', false],
    ]);
  });

  it('notices when a development dependency reaches production', async () => {
    const lock = (dev: boolean) =>
      JSON.stringify({
        lockfileVersion: 3,
        packages: { '': {}, 'node_modules/a': { version: '1.0.0', ...(dev && { dev }) } },
      });
    repository.write('package-lock.json', lock(true)).commit(at(1));
    expect((await read()).exposures[0]?.isDevOnly).toBe(true);
    repository.write('package-lock.json', lock(false)).commit(at(2));
    expect((await read()).exposures[0]?.isDevOnly).toBe(false);
  });

  it('cannot be misled by control characters in a commit message', async () => {
    const sha = repository.lock({ a: '1.0.0' }).commit({
      at: '2025-09-01T00:00:00Z',
      message: 'x\x1edeadbeef\x1f2001-01-01\x1fFake\x1fy (#5)',
    });
    const { commits } = await read();
    expect(commits).toHaveLength(1);
    expect(commits[0]).toMatchObject({ sha, authorName: 'Test Author' });
  });

  it('reads lockfiles larger than one pipe buffer', async () => {
    const many = (version: string) =>
      Object.fromEntries(Array.from({ length: 4_000 }, (_, i) => [`package-${i}`, version]));
    repository.lock(many('1.0.0')).commit(at(1));
    repository.lock(many('2.0.0')).commit(at(2));
    expect((await read()).exposures).toHaveLength(8_000);
  });

  it('skips lockfiles over the size limit without losing its place in the stream', async () => {
    repository.lock({ a: '1.0.0' }).commit(at(1));
    repository.write('package-lock.json', ' '.repeat(5_000)).commit(at(2));
    repository.lock({ b: '1.0.0', a: '2.0.0' }).commit({ ...at(3), author: 'Zoë' });

    const { exposures, skippedSnapshotCount } = await read({ maxLockfileBytes: 1_000 });

    expect(skippedSnapshotCount).toBe(1);
    expect(exposures.map((e) => `${e.packageName}@${e.version}`)).toEqual([
      'a@1.0.0',
      'b@1.0.0',
      'a@2.0.0',
    ]);
  });

  it('ignores vendored lockfiles inside node_modules', async () => {
    repository.lock({ a: '1.0.0' }, 'node_modules/x/package-lock.json').commit(at(1));
    expect((await read()).lockfilePaths).toEqual([]);
  });
});
