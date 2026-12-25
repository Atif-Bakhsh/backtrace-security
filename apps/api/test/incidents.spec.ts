import request from 'supertest';
import { IndexingService } from '../src/modules/history/indexing.service';
import { createTestApp } from './test-app';

type TestApp = Awaited<ReturnType<typeof createTestApp>>;

describe('Indexing and incident search', () => {
  let test: TestApp;
  let indexing: IndexingService;

  beforeAll(async () => {
    test = await createTestApp();
    indexing = test.app.get(IndexingService, { strict: false });
  });
  afterAll(() => test.close());
  afterEach(() => test.dataSource.query('TRUNCATE repositories CASCADE'));

  const search = (query: Record<string, string>) =>
    request(test.server).get('/api/v1/incidents/search').query(query);

  it('reports when a version arrived, when it left, and what brought it in', async () => {
    const repository = await test.createRepository('web');
    repository.git
      .lock({ debug: '4.4.1' })
      .commit({ at: '2025-09-01T00:00:00Z', message: 'Start (#1)' });
    repository.git
      .lock({ debug: '4.4.2' })
      .commit({ at: '2025-09-08T00:00:00Z', message: 'Update (#2)', author: 'Omar' });
    repository.git
      .lock({ debug: '4.4.1' })
      .commit({ at: '2025-09-08T06:00:00Z', message: 'Revert (#3)' });
    await indexing.index(await repository.load());

    const { body } = await search({ package: 'debug', version: '4.4.2' }).expect(200);

    expect(body.verdict).toBe('previously_exposed');
    expect(body.coverage).toEqual({
      repositoriesTotal: 1,
      repositoriesSearched: 1,
      checkedAt: expect.any(String),
      gaps: [],
    });
    expect(body.matches).toHaveLength(1);
    expect(body.matches[0]).toMatchObject({
      status: 'removed',
      isDirect: true,
      dependencyPath: ['debug'],
      exposedForSeconds: 6 * 60 * 60,
      introduced: { authorName: 'Omar', pullRequest: { number: 2, url: null } },
      removed: { pullRequest: { number: 3 } },
    });
  });

  it('accepts ranges, including prerelease versions, and puts present matches first', async () => {
    const repository = await test.createRepository('web');
    const packages = [{ a: '1.0.0' }, { a: '1.1.0-beta.1' }, { a: '2.0.0' }];
    packages.forEach((locked, day) =>
      repository.git.lock(locked).commit({ at: `2025-01-0${day + 1}T00:00:00Z`, message: 'x' }),
    );
    await indexing.index(await repository.load());

    const versionsFor = async (version?: string) => {
      const { body } = await search({ package: 'a', ...(version && { version }) }).expect(200);
      return [body.verdict, ...body.matches.map((match: { version: string }) => match.version)];
    };
    expect(await versionsFor()).toEqual(['exposed', '2.0.0', '1.1.0-beta.1', '1.0.0']);
    expect(await versionsFor('>=1.0.0 <2.0.0')).toEqual([
      'previously_exposed',
      '1.1.0-beta.1',
      '1.0.0',
    ]);
    expect(await versionsFor('9.0.0')).toEqual(['no_match']);
  });

  it('replaces history when the branch moves, and does nothing when it has not', async () => {
    const repository = await test.createRepository('web');
    repository.git.lock({ a: '1.0.0' }).commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    await indexing.index(await repository.load());
    const { indexedAt } = await repository.load();

    await indexing.index(await repository.load());
    expect((await repository.load()).indexedAt).toEqual(indexedAt);

    repository.git.lock({ a: '2.0.0' }).commit({ at: '2025-01-02T00:00:00Z', message: 'Two' });
    await indexing.index(await repository.load());
    const { body } = await search({ package: 'a' });
    expect(body.matches.map(({ version }: { version: string }) => version)).toEqual([
      '2.0.0',
      '1.0.0',
    ]);
  });

  it('keeps the old history and says so when an update fails', async () => {
    const repository = await test.createRepository('web');
    repository.git.lock({ a: '1.0.0' }).commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    await indexing.index(await repository.load());
    repository.git.destroy();

    await expect(indexing.index(await repository.load())).rejects.toThrow();

    expect((await repository.load()).failureCode).toBe('REPOSITORY_NOT_ACCESSIBLE');
    const { body } = await search({ package: 'a' });
    expect(body.matches).toHaveLength(1);
    expect(body.coverage.gaps).toEqual([
      { repositoryId: repository.id, fullName: 'test/web', reason: 'update_failed' },
    ]);
  });

  it('never reports no match without saying what it could not see', async () => {
    await test.createRepository('waiting');
    const { body } = await search({ package: 'a' });
    expect(body).toMatchObject({
      verdict: 'no_match',
      coverage: {
        repositoriesTotal: 1,
        repositoriesSearched: 0,
        gaps: [{ reason: 'not_indexed' }],
      },
    });
  });

  it('says when a project no longer has an npm lockfile', async () => {
    const repository = await test.createRepository('moved');
    repository.git.lock({ a: '1.0.0' }).commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    repository.git
      .remove('package-lock.json')
      .write('pnpm-lock.yaml', 'packages: {}')
      .commit({ at: '2025-01-02T00:00:00Z', message: 'Move to pnpm' });
    await indexing.index(await repository.load());

    const { body } = await search({ package: 'a', version: '2.0.0' });
    expect(body.verdict).toBe('no_match');
    expect(body.coverage.gaps).toMatchObject([{ reason: 'no_lockfile' }]);
  });

  it('survives two runs for the same repository at once', async () => {
    const repository = await test.createRepository('web');
    repository.git.lock({ a: '1.0.0' }).commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    const stale = await repository.load();
    await Promise.all([indexing.index(stale), indexing.index(stale)]);

    expect((await repository.load()).status).toBe('ready');
    expect((await search({ package: 'a' })).body.matches).toHaveLength(1);
  });

  it('lists the package changes in each commit, newest first', async () => {
    const repository = await test.createRepository('web');
    const many = Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`p${i}`, '1.0.0']));
    repository.git.lock(many).commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    repository.git
      .lock({ ...many, p0: '2.0.0' })
      .commit({ at: '2025-01-02T00:00:00Z', message: 'Two' });
    repository.git
      .write('package-lock.json', JSON.stringify({ lockfileVersion: 3, packages: {} }))
      .commit({ at: '2025-01-03T00:00:00Z', message: 'Clear' });
    await indexing.index(await repository.load());

    const { body } = await request(test.server)
      .get(`/api/v1/repositories/${repository.id}/changes`)
      .query({ limit: 2, page: 1 })
      .expect(200);
    expect(body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(body.items[0]).toMatchObject({ addedCount: 0, removedCount: 25 });
    expect(body.items[0].removed).toHaveLength(20);
    expect(body.items[1]).toMatchObject({
      commit: { subject: 'Two' },
      added: [{ packageName: 'p0', version: '2.0.0' }],
      removed: [{ packageName: 'p0', version: '1.0.0' }],
    });
  });

  it('checks known attacks without being told which packages to look for', async () => {
    const repository = await test.createRepository('web');
    repository.git
      .lock({ chalk: '5.6.1', debug: '4.4.1', 'flatmap-stream': '0.1.1' })
      .commit({ at: '2025-09-08T00:00:00Z', message: 'One' });
    repository.git
      .lock({ chalk: '5.6.2', debug: '4.4.1', 'flatmap-stream': '0.1.1' })
      .commit({ at: '2025-09-09T00:00:00Z', message: 'Two' });
    await indexing.index(await repository.load());

    const { body } = await request(test.server).get('/api/v1/incidents/known').expect(200);
    const attack = (id: string) => body.items.find((item: { id: string }) => item.id === id);
    expect(attack('debug-chalk-2025')).toMatchObject({
      verdict: 'previously_exposed',
      exposures: [{ packageName: 'chalk', version: '5.6.1' }],
    });
    expect(attack('flatmap-stream-2018').verdict).toBe('exposed');
    expect(attack('nx-2025')).toMatchObject({ verdict: 'no_match', exposures: [] });
    expect(body.coverage.repositoriesSearched).toBe(1);
  });

  it('suggests names by prefix, treating wildcards as plain text', async () => {
    const repository = await test.createRepository('web');
    repository.git
      .lock({ debug: '4.4.1', 'debug-extra': '1.0.0', lodash: '4.0.0', lodash_a: '1.0.0' })
      .commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    await indexing.index(await repository.load());

    const suggest = async (prefix: string) =>
      (await request(test.server).get('/api/v1/packages').query({ prefix }).expect(200)).body.items;
    expect(await suggest('deb')).toEqual(['debug', 'debug-extra']);
    expect(await suggest('Deb')).toEqual(['debug', 'debug-extra']);
    expect(await suggest('lodash_')).toEqual(['lodash_a']);
    expect(await suggest('%')).toEqual([]);
  });

  it('finds a package typed with capitals', async () => {
    const repository = await test.createRepository('web');
    repository.git
      .lock({ debug: '4.4.1', JSONStream: '1.3.5' })
      .commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    await indexing.index(await repository.load());

    const found = async (name: string) => (await search({ package: name }).expect(200)).body;
    expect(await found('Debug')).toMatchObject({
      query: { packageName: 'debug' },
      verdict: 'exposed',
    });
    expect(await found('JSONStream')).toMatchObject({
      query: { packageName: 'JSONStream' },
      verdict: 'exposed',
    });
  });

  it('rejects control characters instead of failing on them', async () => {
    const repository = await test.createRepository('web');
    for (const url of [
      'packages?prefix=%00',
      `repositories/${repository.id}/packages?search=%00`,
    ]) {
      const { body } = await request(test.server).get(`/api/v1/${url}`).expect(400);
      expect(body.code).toBe('VALIDATION_FAILED');
    }
  });

  it('lists what a repository uses now, and since when', async () => {
    const repository = await test.createRepository('web');
    repository.git
      .lock({ debug: '4.4.1', eslint: '9.0.0' })
      .commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    repository.git
      .lock({ debug: '4.4.3', eslint: '9.0.0' })
      .commit({ at: '2025-01-02T00:00:00Z', message: 'Two' });
    await indexing.index(await repository.load());

    const list = async (query: object) =>
      (
        await request(test.server)
          .get(`/api/v1/repositories/${repository.id}/packages`)
          .query(query)
          .expect(200)
      ).body;
    expect(await list({ limit: 1 })).toMatchObject({
      meta: { total: 2, totalPages: 2 },
      items: [{ packageName: 'debug', version: '4.4.3', introduced: { subject: 'Two' } }],
    });
    expect((await list({ search: 'LINT' })).items).toMatchObject([
      { packageName: 'eslint', isDirect: true, openFindingCount: 0 },
    ]);

    repository.git
      .lock({ JSONStream: '1.3.5' })
      .commit({ at: '2025-01-03T00:00:00Z', message: 'Three' });
    await indexing.index(await repository.load());
    expect((await list({ search: 'JSONStream' })).items).toHaveLength(1);
  });

  it.each([
    [{}, 'VALIDATION_FAILED'],
    [{ package: 'not a package' }, 'VALIDATION_FAILED'],
    [{ package: 'a', surprise: '1' }, 'VALIDATION_FAILED'],
    [{ package: 'a', version: 'newest' }, 'INVALID_VERSION_RANGE'],
  ])('rejects %j', async (query, code) => {
    const { body } = await search(query).expect(400);
    expect(body).toMatchObject({ statusCode: 400, code });
  });
});
