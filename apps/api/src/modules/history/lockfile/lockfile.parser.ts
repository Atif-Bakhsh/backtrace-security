import {
  isObject,
  isRegistryPackage,
  packageKey,
  type JsonObject,
  type LockedPackage,
  type PackageKey,
  type ParsedLockfile,
} from './lockfile.types';
import { PackagesTree } from './packages-tree';

export class UnreadableLockfileError extends Error {}

export function parseLockfile(content: string): ParsedLockfile {
  const lockfile = parseJson(content);

  // Version 2 files carry both shapes. `packages` is the complete one.
  if (isObject(lockfile.packages)) return parsePackages(lockfile.packages);
  if (isObject(lockfile.dependencies)) return parseLegacyDependencies(lockfile.dependencies);
  // Version 1 leaves the list out when there is nothing in it. Later versions never do.
  if (lockfile.lockfileVersion === 1) {
    return { packages: new Map(), originOf: () => ({ isDirect: null, dependencyPath: null }) };
  }
  throw new UnreadableLockfileError('Not an npm lockfile');
}

function parseJson(content: string): JsonObject {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content.replace(/^\uFEFF/, ''));
  } catch {
    throw new UnreadableLockfileError('Lockfile is not valid JSON');
  }
  if (!isObject(parsed)) throw new UnreadableLockfileError('Lockfile is not a JSON object');
  return parsed;
}

/** lockfileVersion 2 and 3: a flat map keyed by install location. */
function parsePackages(entries: JsonObject): ParsedLockfile {
  const tree = new PackagesTree(entries);
  const packages = new Map<PackageKey, LockedPackage>();
  for (const installed of tree.installedPackages()) addPackage(packages, installed);

  return { packages, originOf: (key) => tree.originOf(key) };
}

/** lockfileVersion 1: nested, with no record of which packages the project asked for. */
function parseLegacyDependencies(root: JsonObject): ParsedLockfile {
  const packages = new Map<PackageKey, LockedPackage>();
  const pending: JsonObject[] = [root];

  for (let level = pending.pop(); level; level = pending.pop()) {
    for (const [installedName, entry] of Object.entries(level)) {
      if (!isObject(entry)) continue;
      const resolved = resolveLegacyVersion(installedName, entry.version);
      if (resolved) addPackage(packages, { ...resolved, isDevOnly: entry.dev === true });
      if (isObject(entry.dependencies)) pending.push(entry.dependencies);
    }
  }

  return { packages, originOf: () => ({ isDirect: null, dependencyPath: null }) };
}

function resolveLegacyVersion(installedName: string, version: unknown) {
  if (typeof version !== 'string') return null;
  const alias = /^npm:(.+)@([^@]+)$/.exec(version);
  const name = alias?.[1] ?? installedName;
  const resolvedVersion = alias?.[2] ?? version;
  return isRegistryPackage(name, resolvedVersion) ? { name, version: resolvedVersion } : null;
}

function addPackage(packages: Map<PackageKey, LockedPackage>, candidate: LockedPackage): void {
  const key = packageKey(candidate.name, candidate.version);
  const existing = packages.get(key);
  // The same version can be installed in several places; one production copy is enough.
  if (existing) existing.isDevOnly &&= candidate.isDevOnly;
  else packages.set(key, { ...candidate });
}
