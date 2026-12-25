import request from 'supertest';
import { AdvisoryScanService } from '../src/modules/findings/advisory-scan.service';
import type { OsvAdvisory, PackageVersion } from '../src/modules/findings/osv/osv.types';
import { GitCommandError } from '../src/modules/history/git/git-client';
import { GitWorkspace } from '../src/modules/history/git/git-workspace';
import { IndexingService } from '../src/modules/history/indexing.service';
import { RefreshService } from '../src/modules/refresh/refresh.service';
import { createTestApp } from './test-app';

type TestApp = Awaited<ReturnType<typeof createTestApp>>;

const ADVISORIES: Record<string, OsvAdvisory> = {
  'GHSA-high': {
    id: 'GHSA-high',
    summary: 'A is vulnerable',
    database_specific: { severity: 'HIGH' },
    affected: [
      {
        package: { ecosystem: 'npm', name: 'a' },
        ranges: [{ type: 'SEMVER', events: [{ introduced: '0' }, { fixed: '1.0.1' }] }],
      },
    ],
  },
  'MAL-1': { id: 'MAL-1', summary: 'B is malware' },
};

describe('Findings and repositories', () => {
  let test: TestApp;
  let vulnerable: Record<string, string>;

  beforeAll(async () => {
    test = await createTestApp();
  });
  afterAll(() => test.close());
  beforeEach(() => {
    vulnerable = { 'a@1.0.0': 'GHSA-high', 'b@1.0.0': 'MAL-1' };
    test.osv.findMatches.mockReset().mockImplementation((packages: PackageVersion[]) =>
      packages.map(({ packageName, version }) => {
        const id = vulnerable[`${packageName}@${version}`];
        return id ? [{ id, modified: '1' }] : [];
      }),
    );
    test.osv.getAdvisories
      .mockReset()
      .mockImplementation((ids: string[]) => ids.map((id) => ADVISORIES[id]));
    test.queue.add.mockClear();
  });
  afterEach(() => test.dataSource.query('TRUNCATE repositories, advisories CASCADE'));

  async function scan(repository: Awaited<ReturnType<TestApp['createRepository']>>) {
    await test.app.get(IndexingService, { strict: false }).index(await repository.load());
    await test.app.get(AdvisoryScanService, { strict: false }).scan(repository.id);
  }
  const findings = async (query: Record<string, string> = {}) =>
    (await request(test.server).get('/api/v1/findings').query(query).expect(200)).body;

  it('catches up on repositories whose daily scan was missed', async () => {
    const [recent, old, never] = await Promise.all(
      ['recent', 'old', 'never'].map((name) => test.createRepository(name)),
    );
    await test.dataSource.query(
      `UPDATE repositories SET head_sha = 'abc', last_scanned_at = now() - CASE name
         WHEN 'recent' THEN interval '1 hour' WHEN 'old' THEN interval '25 hours' END`,
    );
    await test.app.get(RefreshService, { strict: false }).refreshOverdue();
    const [queued] = test.queue.add.mock.calls[0] as [string[]];
    expect(queued.sort()).toEqual([old?.id, never?.id].sort());
    expect(queued).not.toContain(recent?.id);
  });

  it('opens findings, resolves them once the package leaves, and reopens them', async () => {
    const repository = await test.createRepository('web');
    repository.git
      .lock({ a: '1.0.0', b: '1.0.0', c: '1.0.0' })
      .commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    await scan(repository);

    const opened = await findings();
    expect(opened.items).toMatchObject([
      { packageName: 'b', status: 'open', fixedVersion: null, advisory: { isMalware: true } },
      { packageName: 'a', status: 'open', fixedVersion: '1.0.1', advisory: { severity: 'high' } },
    ]);
    const unread = await test.createRepository('unread');
    await test.createRepository('waiting');
    unread.git.lock({ c: '1.0.0' }).commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    await test.app.get(IndexingService, { strict: false }).index(await unread.load());
    const summary = await request(test.server).get('/api/v1/findings/summary');
    expect(summary.body.unscannedRepositoryCount).toBe(1);
    expect(summary.body.open).toMatchObject({ critical: 1, high: 1, malware: 1, total: 2 });

    repository.git.lock({ a: '1.0.1' }).commit({ at: '2025-01-02T00:00:00Z', message: 'Fix' });
    await scan(repository);
    expect((await findings({ status: 'open' })).meta.total).toBe(0);
    expect((await findings({ status: 'resolved' })).items[0].resolvedAt).not.toBeNull();

    repository.git.lock({ a: '1.0.0' }).commit({ at: '2025-01-03T00:00:00Z', message: 'Oops' });
    await scan(repository);
    const reopened = await findings({ status: 'open' });
    expect(reopened.items).toHaveLength(1);
    expect(reopened.items[0]).toMatchObject({ packageName: 'a', resolvedAt: null });
    expect(reopened.items[0].firstDetectedAt).toBe(opened.items[1].firstDetectedAt);
  });

  it('downloads an advisory again only when it has changed', async () => {
    const repository = await test.createRepository('web');
    repository.git.lock({ a: '1.0.0' }).commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    await scan(repository);
    await scan(repository);
    expect(test.osv.getAdvisories).toHaveBeenLastCalledWith([]);

    test.osv.findMatches.mockResolvedValue([[{ id: 'GHSA-high', modified: '2' }]]);
    await scan(repository);
    expect(test.osv.getAdvisories).toHaveBeenLastCalledWith(['GHSA-high']);
  });

  it('resolves nothing when OSV is unreachable', async () => {
    const repository = await test.createRepository('web');
    repository.git.lock({ a: '1.0.0' }).commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    await scan(repository);
    const { lastScannedAt } = await repository.load();

    test.osv.findMatches.mockRejectedValue(new Error('unreachable'));
    await expect(scan(repository)).rejects.toThrow('unreachable');

    expect((await findings({ status: 'open' })).meta.total).toBe(1);
    expect((await repository.load()).lastScannedAt).toEqual(lastScannedAt);
  });

  it('filters, sorts and pages', async () => {
    const [web, api] = [await test.createRepository('web'), await test.createRepository('api')];
    for (const { git } of [web, api]) {
      git.lock({ a: '1.0.0', b: '1.0.0' }).commit({ at: '2025-01-01T00:00:00Z', message: 'One' });
    }
    await scan(web);
    await scan(api);

    expect((await findings({ severity: 'high' })).meta.total).toBe(2);
    expect((await findings({ repositoryId: web.id })).meta.total).toBe(2);
    const byName = await findings({ orderBy: 'packageName', order: 'asc', limit: '3', page: '2' });
    expect(byName.meta).toEqual({ page: 2, limit: 3, total: 4, totalPages: 2 });
    expect(byName.items.map((item: { packageName: string }) => item.packageName)).toEqual(['b']);
    await request(test.server).get('/api/v1/findings?orderBy=id;drop').expect(400);
  });

  describe('POST /repositories', () => {
    const add = (url: string) => request(test.server).post('/api/v1/repositories').send({ url });
    let readHead: jest.SpyInstance;

    beforeEach(() => {
      readHead = jest
        .spyOn(test.app.get(GitWorkspace, { strict: false }), 'readHead')
        .mockResolvedValue({ sha: 'a'.repeat(40), branch: 'main' });
    });
    afterEach(() => readHead.mockRestore());

    it('queues a new repository, and treats a second request as a refresh', async () => {
      const first = await add('https://github.com/Acme/Web').expect(202);
      const second = await add('acme/web').expect(202);
      expect(first.body).toMatchObject({ fullName: 'Acme/Web', status: 'queued' });
      expect(second.body.id).toBe(first.body.id);
      expect(test.queue.add).toHaveBeenCalledTimes(2);
    });

    it('stores one row when two requests race', async () => {
      const responses = await Promise.all([add('acme/web'), add('acme/web')]);
      expect(new Set(responses.map(({ body }) => body.id)).size).toBe(1);
    });

    it('rejects links that are not GitHub repositories, and ones it cannot read', async () => {
      expect((await add('https://gitlab.com/a/b').expect(400)).body.code).toBe(
        'INVALID_REPOSITORY_URL',
      );
      readHead.mockRejectedValue(new GitCommandError('not found'));
      expect((await add('acme/typo').expect(422)).body.code).toBe('REPOSITORY_NOT_ACCESSIBLE');
      const { body } = await request(test.server).get('/api/v1/repositories');
      expect(body.items).toEqual([]);
    });

    it('stops at the configured limit', async () => {
      for (let i = 0; i < 5; i++) await test.createRepository(`r${i}`);
      expect((await add('acme/web').expect(409)).body.code).toBe('REPOSITORY_LIMIT_REACHED');
    });
  });

  it('answers unknown routes and repositories in the documented shape', async () => {
    const unknown = await request(test.server)
      .get('/api/v1/repositories/00000000-0000-4000-8000-000000000000')
      .expect(404);
    expect(unknown.body.code).toBe('REPOSITORY_NOT_FOUND');
    const route = await request(test.server).get('/api/v1/nothing').expect(404);
    expect(route.body.code).toBe('ROUTE_NOT_FOUND');
    const oversized = await request(test.server)
      .post('/api/v1/repositories')
      .send({ url: 'x'.repeat(200_000) })
      .expect(413);
    expect(oversized.body.code).toBe('VALIDATION_FAILED');
  });

  it('reports itself unhealthy when the database is gone', async () => {
    await request(test.server).get('/api/v1/health').expect(200, { status: 'ok' });
    const query = jest.spyOn(test.dataSource, 'query').mockRejectedValueOnce(new Error('gone'));
    const { body } = await request(test.server).get('/api/v1/health').expect(503);
    expect(body.code).toBe('SERVICE_UNAVAILABLE');
    query.mockRestore();
  });
});
