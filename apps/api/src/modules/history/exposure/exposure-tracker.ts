import type { ParsedLockfile, PackageKey, PackageOrigin } from '../lockfile/lockfile.types';

/** `isDirect` and `dependencyPath` describe the moment the package was introduced. */
export type TrackedExposure = PackageOrigin & {
  lockfilePath: string;
  packageName: string;
  version: string;
  isDevOnly: boolean;
  introducedBy: string;
  /** The package may have been present earlier than `introducedBy`. */
  introducedOnOrBefore: boolean;
  removedBy: string | null;
  /** The package may have left earlier than `removedBy`. */
  removedOnOrBefore: boolean;
};

type LockfileState = {
  exists: boolean;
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
      const current = lockfile.packages.get(key);
      if (current) {
        // A development tool that production starts using is no longer development only.
        exposure.isDevOnly &&= current.isDevOnly;
        continue;
      }
      exposure.removedBy = sha;
      exposure.removedOnOrBefore = state.hasBlindSpot;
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
        removedOnOrBefore: false,
      };
      state.open.set(key, exposure);
      this.exposures.push(exposure);
    }

    state.exists = true;
    state.hasBlindSpot = false;
  }

  recordDeletion(path: string, sha: string): void {
    this.recordSnapshot(path, sha, EMPTY_LOCKFILE, false);
    this.stateOf(path, false).exists = false;
  }

  /** Keeps the last known state and marks what follows as only approximately dated. */
  recordUnreadable(path: string, startsMidHistory: boolean): void {
    const state = this.stateOf(path, startsMidHistory);
    state.exists = true;
    state.hasBlindSpot = true;
  }

  results(): TrackedExposure[] {
    return this.exposures;
  }

  /** Lockfiles that exist after the last recorded commit. */
  get presentLockfileCount(): number {
    return [...this.lockfiles.values()].filter(({ exists }) => exists).length;
  }

  /** True when what a lockfile holds now is only known from an earlier version of it. */
  get endsInBlindSpot(): boolean {
    return [...this.lockfiles.values()].some(({ exists, hasBlindSpot }) => exists && hasBlindSpot);
  }

  private stateOf(path: string, startsMidHistory: boolean): LockfileState {
    let state = this.lockfiles.get(path);
    if (!state) {
      state = { exists: true, open: new Map(), hasBlindSpot: startsMidHistory };
      this.lockfiles.set(path, state);
    }
    return state;
  }
}
