import type { ParsedLockfile, PackageKey, PackageOrigin } from '../lockfile/lockfile.types';

export type TrackedExposure = PackageOrigin & {
  lockfilePath: string;
  packageName: string;
  version: string;
  isDevOnly: boolean;
  introducedBy: string;
  /** The package may have been present earlier than `introducedBy`. */
  introducedOnOrBefore: boolean;
  removedBy: string | null;
};

type LockfileState = {
  open: Map<PackageKey, TrackedExposure>;
  hasBlindSpot: boolean;
};

const EMPTY_LOCKFILE: ParsedLockfile = {
  packages: new Map(),
  originOf: () => ({ isDirect: null, dependencyPath: null }),
};

/**
 * Turns an ordered series of lockfile snapshots into intervals: one record for each
 * continuous stay of a package version in a lockfile. Feed it oldest commit first.
 */
export class ExposureTracker {
  private readonly lockfiles = new Map<string, LockfileState>();
  private readonly exposures: TrackedExposure[] = [];

  /** @param startsMidHistory the lockfile existed before the first commit being read */
  recordSnapshot(
    path: string,
    sha: string,
    lockfile: ParsedLockfile,
    startsMidHistory: boolean,
  ): void {
    const state = this.stateOf(path, startsMidHistory);

    for (const [key, exposure] of state.open) {
      if (lockfile.packages.has(key)) continue;
      exposure.removedBy = sha;
      state.open.delete(key);
    }

    for (const [key, { name, version, isDevOnly }] of lockfile.packages) {
      if (state.open.has(key)) continue;
      const exposure: TrackedExposure = {
        lockfilePath: path,
        packageName: name,
        version,
        isDevOnly,
        ...lockfile.originOf(key),
        introducedBy: sha,
        introducedOnOrBefore: state.hasBlindSpot,
        removedBy: null,
      };
      state.open.set(key, exposure);
      this.exposures.push(exposure);
    }

    state.hasBlindSpot = false;
  }

  recordDeletion(path: string, sha: string): void {
    this.recordSnapshot(path, sha, EMPTY_LOCKFILE, false);
  }

  /** Keeps the last known state and marks what follows as only approximately dated. */
  recordUnreadable(path: string, startsMidHistory: boolean): void {
    this.stateOf(path, startsMidHistory).hasBlindSpot = true;
  }

  results(): TrackedExposure[] {
    return this.exposures;
  }

  private stateOf(path: string, startsMidHistory: boolean): LockfileState {
    let state = this.lockfiles.get(path);
    if (!state) {
      state = { open: new Map(), hasBlindSpot: startsMidHistory };
      this.lockfiles.set(path, state);
    }
    return state;
  }
}
