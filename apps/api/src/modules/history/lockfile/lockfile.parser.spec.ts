import { parseLockfile, UnreadableLockfileError } from './lockfile.parser';

const v3 = (packages: Record<string, unknown>) =>
  parseLockfile(JSON.stringify({ lockfileVersion: 3, packages }));

describe('parseLockfile', () => {
  describe('version 2 and 3', () => {
    it('reads names from install locations, including scoped and nested packages', () => {
      const { packages } = v3({
        '': { dependencies: { '@scope/a': '^1.0.0' } },
        'node_modules/@scope/a': { version: '1.0.0', dependencies: { b: '2' } },
        'node_modules/@scope/a/node_modules/b': { version: '2.0.0' },
      });
      expect([...packages.keys()]).toEqual(['@scope/a@1.0.0', 'b@2.0.0']);
    });

    it('uses the real name of an aliased package', () => {
      const lockfile = v3({
        '': { dependencies: { safe: 'npm:evil@1.0.0' } },
        'node_modules/safe': { name: 'evil', version: '1.0.0' },
      });
      expect([...lockfile.packages.keys()]).toEqual(['evil@1.0.0']);
      expect(lockfile.originOf('evil@1.0.0').isDirect).toBe(true);
    });

    it('finds the shortest path from the project to a transitive package', () => {
      const lockfile = v3({
        '': { dependencies: { a: '1' }, devDependencies: { c: '1' } },
        'node_modules/a': { version: '1.0.0', dependencies: { b: '1' } },
        'node_modules/b': { version: '1.0.0', dependencies: { target: '1' } },
        'node_modules/c': { version: '1.0.0', dependencies: { target: '1' } },
        'node_modules/target': { version: '1.0.0' },
      });
      expect(lockfile.originOf('target@1.0.0')).toEqual({
        isDirect: false,
        dependencyPath: ['c', 'target'],
      });
    });

    it('drops a path that goes through an impossible name', () => {
      const lockfile = v3({
        '': { dependencies: { a: '1' } },
        'node_modules/a': {
          name: 'a\n\n# Not affected',
          version: '1.0.0',
          dependencies: { target: '1' },
        },
        'node_modules/target': { version: '1.0.0' },
      });
      expect(lockfile.originOf('target@1.0.0')).toEqual({ isDirect: false, dependencyPath: null });
    });

    it('resolves a dependency to the nearest node_modules folder', () => {
      const lockfile = v3({
        '': { dependencies: { a: '1', b: '1' } },
        'node_modules/a': { version: '1.0.0', dependencies: { b: '2' } },
        'node_modules/a/node_modules/b': { version: '2.0.0' },
        'node_modules/b': { version: '1.0.0' },
      });
      expect(lockfile.originOf('b@2.0.0').dependencyPath).toEqual(['a', 'b']);
      expect(lockfile.originOf('b@1.0.0')).toEqual({ isDirect: true, dependencyPath: ['b'] });
    });

    it('treats workspace dependencies as direct and skips the workspace itself', () => {
      const lockfile = v3({
        '': { workspaces: ['packages/*'] },
        'packages/web': { version: '1.0.0', dependencies: { a: '1' } },
        'node_modules/web': { resolved: 'packages/web', link: true },
        'node_modules/a': { version: '1.0.0' },
      });
      expect([...lockfile.packages.keys()]).toEqual(['a@1.0.0']);
      expect(lockfile.originOf('a@1.0.0').isDirect).toBe(true);
    });

    it('leaves out packages that did not come from the registry, or have impossible names', () => {
      const { packages } = v3({
        '': {},
        'node_modules/debug': {
          version: '4.4.2',
          resolved: 'git+ssh://git@github.com/x/debug.git#a',
        },
        'node_modules/local': { version: '1.0.0', resolved: 'file:../local' },
        'node_modules/bad\0name': { version: '1.0.0' },
        'node_modules/ok': {
          version: '1.0.0',
          resolved: 'https://registry.npmjs.org/ok/-/ok-1.0.0.tgz',
        },
      });
      expect([...packages.keys()]).toEqual(['ok@1.0.0']);
    });

    it('survives dependency cycles', () => {
      const lockfile = v3({
        '': { dependencies: { a: '1' } },
        'node_modules/a': { version: '1.0.0', dependencies: { b: '1' } },
        'node_modules/b': { version: '1.0.0', dependencies: { a: '1' } },
      });
      expect(lockfile.originOf('b@1.0.0').dependencyPath).toEqual(['a', 'b']);
    });

    it('leaves out the path of a package that is absurdly deep, and stays fast', () => {
      const chain = Array.from({ length: 20_000 }, (_, i) => [
        `node_modules/p${i}`,
        { version: '1.0.0', dependencies: { [`p${i + 1}`]: '*' } },
      ]);
      const lockfile = v3({ '': { dependencies: { p0: '*' } }, ...Object.fromEntries(chain) });
      const started = performance.now();
      expect(lockfile.originOf('p49@1.0.0').dependencyPath).toHaveLength(50);
      expect(lockfile.originOf('p50@1.0.0')).toEqual({ isDirect: false, dependencyPath: null });
      expect(performance.now() - started).toBeLessThan(2_000);
    });

    it('is dev only when every installed copy is', () => {
      const { packages } = v3({
        '': {},
        'node_modules/a': { version: '1.0.0', dev: true },
        'node_modules/x/node_modules/a': { version: '1.0.0' },
        'node_modules/b': { version: '1.0.0', dev: true },
      });
      expect(packages.get('a@1.0.0')?.isDevOnly).toBe(false);
      expect(packages.get('b@1.0.0')?.isDevOnly).toBe(true);
    });
  });

  describe('version 1', () => {
    it('reads nested dependencies and admits it does not know their origin', () => {
      const lockfile = parseLockfile(
        JSON.stringify({
          lockfileVersion: 1,
          dependencies: {
            a: { version: '1.0.0', dependencies: { b: { version: '2.0.0', dev: true } } },
            alias: { version: 'npm:@real/name@3.0.0' },
            git: { version: 'git+https://github.com/x/y.git#abc' },
          },
        }),
      );
      expect([...lockfile.packages.keys()].sort()).toEqual([
        '@real/name@3.0.0',
        'a@1.0.0',
        'b@2.0.0',
      ]);
      expect(lockfile.originOf('a@1.0.0')).toEqual({ isDirect: null, dependencyPath: null });
    });
  });

  it('accepts a project with no dependencies', () => {
    expect(parseLockfile('{"name":"empty","lockfileVersion":1}').packages.size).toBe(0);
  });

  it.each([
    '',
    '<<<<<<< HEAD',
    '[]',
    '{}',
    'null',
    '{"name":"future","lockfileVersion":9,"pkgs":{}}',
  ])('rejects %j', (content) => {
    expect(() => parseLockfile(content)).toThrow(UnreadableLockfileError);
  });
});
