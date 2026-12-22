import type { DependencyChange, PackageVersion } from '@/lib/api/types';

export type VersionUpdate = { packageName: string; from: string; to: string };

export type ChangeSummary = {
  updated: VersionUpdate[];
  added: PackageVersion[];
  removed: PackageVersion[];
  unlistedCount: number;
};

function findOnlyVersion(list: PackageVersion[], name: string): string | undefined {
  const matches = list.filter(({ packageName }) => packageName === name);
  return matches.length === 1 ? matches[0]?.version : undefined;
}

/** Pairs a removed and an added version of the same package, when there is exactly one of each. */
export function summarizeChange(change: DependencyChange): ChangeSummary {
  const updated = change.added.flatMap(({ packageName }) => {
    const from = findOnlyVersion(change.removed, packageName);
    const to = findOnlyVersion(change.added, packageName);
    return from && to ? [{ packageName, from, to }] : [];
  });

  const updatedNames = new Set(updated.map(({ packageName }) => packageName));
  const isUnpaired = ({ packageName }: PackageVersion) => !updatedNames.has(packageName);
  const listed = change.added.length + change.removed.length;

  return {
    updated,
    added: change.added.filter(isUnpaired),
    removed: change.removed.filter(isUnpaired),
    unlistedCount: change.addedCount + change.removedCount - listed,
  };
}
