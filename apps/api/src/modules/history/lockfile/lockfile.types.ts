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

export const PACKAGE_NAME = /^(?=.{1,214}$)(?:@[\w.~-]+\/)?[\w.~-]+$/;

export function isRegistryPackage(name: string, version: unknown): version is string {
  return PACKAGE_NAME.test(name) && typeof version === 'string' && valid(version) !== null;
}
