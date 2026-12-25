import {
  PACKAGE_NAME,
  isObject,
  isRegistryPackage,
  packageKey,
  type JsonObject,
  type LockedPackage,
  type PackageKey,
  type PackageOrigin,
} from './lockfile.types';

type Node = { location: string; name: string; entry: JsonObject };
type Visit = { node: Node; parent: Visit | null; depth: number };

const NODE_MODULES = 'node_modules/';
/** Longer paths help nobody, and one path per package of a very deep tree would not fit in memory. */
const MAX_PATH_LENGTH = 50;

/** The install tree described by the `packages` map of a version 2 or 3 lockfile. */
export class PackagesTree {
  private readonly nodes = new Map<string, Node>();
  private origins: Map<PackageKey, PackageOrigin> | null = null;

  constructor(entries: JsonObject) {
    for (const [location, entry] of Object.entries(entries)) {
      if (!isObject(entry)) continue;
      this.nodes.set(location, { location, name: nameOf(location, entry), entry });
    }
  }

  *installedPackages(): Generator<LockedPackage> {
    for (const { location, name, entry } of this.nodes.values()) {
      if (isProjectOwned(location) || entry.link === true) continue;
      if (!isFromRegistry(entry) || !isRegistryPackage(name, entry.version)) continue;
      yield {
        name,
        version: entry.version,
        isDevOnly: entry.dev === true,
      };
    }
  }

  originOf(key: PackageKey): PackageOrigin {
    // Only newly introduced packages need an origin, so most snapshots never pay for this.
    this.origins ??= this.traceOrigins();
    return this.origins.get(key) ?? { isDirect: false, dependencyPath: null };
  }

  /** Breadth first from the project's own manifests, so each path found is a shortest one. */
  private traceOrigins(): Map<PackageKey, PackageOrigin> {
    const origins = new Map<PackageKey, PackageOrigin>();
    const visited = new Set<string>();
    const queue: Visit[] = [];

    for (const node of this.nodes.values()) {
      if (!isProjectOwned(node.location)) continue;
      visited.add(node.location);
      queue.push({ node, parent: null, depth: 0 });
    }

    // Appending while iterating is what makes this a queue.
    for (const visit of queue) {
      for (const dependency of dependencyNames(visit)) {
        const node = this.resolve(visit.node.location, dependency);
        if (!node || visited.has(node.location)) continue;
        visited.add(node.location);

        const next = { node, parent: visit, depth: visit.depth + 1 };
        queue.push(next);
        if (!isRegistryPackage(node.name, node.entry.version)) continue;

        const key = packageKey(node.name, node.entry.version);
        if (!origins.has(key)) {
          origins.set(key, { isDirect: next.depth === 1, dependencyPath: pathTo(next) });
        }
      }
    }
    return origins;
  }

  /** Node's lookup: the nearest node_modules folder, walking up from the dependent. */
  private resolve(from: string, dependency: string): Node | undefined {
    let base = from;
    for (;;) {
      const node = this.nodes.get(`${base ? `${base}/` : ''}${NODE_MODULES}${dependency}`);
      if (node) return node;
      if (!base) return undefined;
      base = parentLocation(base);
    }
  }
}

function nameOf(location: string, entry: JsonObject): string {
  // An aliased install keeps the real package name in `name`.
  if (typeof entry.name === 'string') return entry.name;
  const index = location.lastIndexOf(NODE_MODULES);
  return index === -1 ? location : location.slice(index + NODE_MODULES.length);
}

/** A git or local dependency can carry the version number of a release it is not. */
function isFromRegistry({ resolved }: JsonObject): boolean {
  return typeof resolved !== 'string' || !/^(?:git|file:)/.test(resolved);
}

/** The root project and its workspaces live outside node_modules. */
function isProjectOwned(location: string): boolean {
  return !location.includes(NODE_MODULES);
}

function parentLocation(location: string): string {
  const nested = location.lastIndexOf(`/${NODE_MODULES}`);
  if (nested !== -1) return location.slice(0, nested);
  if (location.startsWith(NODE_MODULES)) return '';
  const slash = location.lastIndexOf('/');
  return slash === -1 ? '' : location.slice(0, slash);
}

function dependencyNames({ node, depth }: Visit): string[] {
  const { dependencies, optionalDependencies, peerDependencies, devDependencies } = node.entry;
  const groups = [dependencies, optionalDependencies, peerDependencies];
  // A published package's devDependencies are never installed for its users.
  if (depth === 0) groups.push(devDependencies);
  return groups.flatMap((group) => (isObject(group) ? Object.keys(group) : []));
}

/**
 * Null when the path is too long, or when a step has an impossible name: the path is shown to
 * people, and anyone can write it.
 */
function pathTo(visit: Visit): string[] | null {
  if (visit.depth > MAX_PATH_LENGTH) return null;
  const path: string[] = [];
  for (let step: Visit | null = visit; step?.parent; step = step.parent)
    path.unshift(step.node.name);
  return path.every((name) => PACKAGE_NAME.test(name)) ? path : null;
}
