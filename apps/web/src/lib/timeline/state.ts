import type { Exposure } from '@/lib/api/types';
import { joinWords } from '@/lib/format';
import { toStay, type Stay } from './scale';

export type StayState = 'unread' | 'before' | 'present' | 'removed';

/** The removing commit no longer contains the version, so the end of a stay is exclusive. */
export function getStateAt(stay: Stay, time: number): StayState {
  if (time < stay.start) return stay.startIsUpperBound ? 'unread' : 'before';
  if (stay.end !== null && time >= stay.end) return 'removed';
  return 'present';
}

export const STATE_LABELS: Record<StayState, string> = {
  unread: 'Not read',
  before: 'Not yet',
  present: 'Present',
  removed: 'Removed',
};

const MAX_NAMED = 3;

function nameSome(names: string[]): string {
  if (names.length <= MAX_NAMED) return joinWords(names);
  return `${names.slice(0, MAX_NAMED).join(', ')} and ${names.length - MAX_NAMED} more`;
}

function groupByVersion(exposures: Exposure[]): [version: string, repositories: string[]][] {
  const groups = new Map<string, Set<string>>();
  for (const { packageName, version, repository } of exposures) {
    const key = `${packageName} ${version}`;
    groups.set(key, (groups.get(key) ?? new Set()).add(repository.fullName));
  }
  return [...groups].map(([key, repositories]) => [key, [...repositories]]);
}

function describePresent(exposures: Exposure[]): string {
  const groups = groupByVersion(exposures);
  const clauses = groups
    .slice(0, MAX_NAMED)
    .map(([version, repositories]) => `${version} was present in ${nameSome(repositories)}`);
  const hidden = groups.length - clauses.length;
  if (hidden > 0) {
    clauses.push(`${hidden} more ${hidden === 1 ? 'version was' : 'versions were'} present`);
  }
  return clauses.join('; ');
}

function describeAbsent(exposures: Exposure[]): string {
  const [first, ...others] = groupByVersion(exposures);
  const repositories = [...new Set(exposures.map(({ repository }) => repository.fullName))];
  const subject =
    first && others.length === 0 ? `${first[0]} was not` : 'none of these versions was';
  const place = repositories.length === 1 ? repositories[0] : 'any of these repositories';
  return `${subject} present in ${place}`;
}

/** States in words what was true at one moment, for the readout and for screen readers. */
export function describeMoment(exposures: Exposure[], time: number): string {
  const states = exposures.map((exposure) => getStateAt(toStay(exposure), time));
  const present = exposures.filter((_, index) => states[index] === 'present');

  if (present.length > 0) return `${describePresent(present)}.`;
  if (states.includes('unread')) return 'this is before the earliest commit that was read.';
  return `${describeAbsent(exposures)}.`;
}
