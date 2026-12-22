import { valid } from 'semver';

export type PackageKey = string;

export type LockedPackage = {
  name: string;
  version: string;
  isDevOnly: boolean;
};

export type PackageOrigin = {
  /** Null when the lockfile format does not record it. */
  isDirect: boolean | null;
  dependencyPath: string[] | null;
};

export type ParsedLockfile = {
  packages: Map<PackageKey, LockedPackage>;
  originOf(key: PackageKey): PackageOrigin;
};

export type JsonObject = Record<string, unknown>;

export function packageKey(name: string, version: string): PackageKey {
  return `${name}@${version}`;
}

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Git, file and tarball dependencies have no registry version to match against. */
export function isRegistryVersion(version: unknown): version is string {
  return typeof version === 'string' && valid(version) !== null;
}
