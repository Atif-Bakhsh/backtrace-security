import type { Copy } from '@/i18n/copy';
import type { Exposure } from '@/lib/api/types';
import { isolate } from '@/lib/bidi';
import { formatNumber, joinWords } from '@/lib/format';
import { toStay, type Stay } from './scale';

export type StayState = 'unread' | 'before' | 'present' | 'removed';

/** The removing commit no longer contains the version, so the end of a stay is exclusive. */
export function getStateAt(stay: Stay, time: number): StayState {
  if (time < stay.start) return stay.startIsUpperBound ? 'unread' : 'before';
  if (stay.end !== null && time >= stay.end) return 'removed';
  return 'present';
}

const MAX_NAMED = 3;

function nameSome(names: string[], { t, locale }: Copy): string {
  if (names.length <= MAX_NAMED) return joinWords(names, locale);
  const count = names.length - MAX_NAMED;
  return t('timeline.moment.moreRepositories', {
    names: names.slice(0, MAX_NAMED).join(t('timeline.moment.nameSeparator')),
    count,
    n: formatNumber(count),
  });
}

type VersionGroup = { version: string; repositories: string[] };

function groupByVersion(exposures: Exposure[], { locale }: Copy): VersionGroup[] {
  const groups = new Map<string, Set<string>>();
  for (const { packageName, version, repository } of exposures) {
    const key = isolate(`${packageName} ${version}`, locale);
    groups.set(key, (groups.get(key) ?? new Set()).add(isolate(repository.fullName, locale)));
  }
  return [...groups].map(([version, names]) => ({ version, repositories: [...names] }));
}

function describePresent(exposures: Exposure[], copy: Copy): string {
  const { t } = copy;
  const groups = groupByVersion(exposures, copy);
  const clauses = groups
    .slice(0, MAX_NAMED)
    .map(({ version, repositories }) =>
      t('timeline.moment.present', { version, repositories: nameSome(repositories, copy) }),
    );
  const count = groups.length - clauses.length;
  if (count > 0) clauses.push(t('timeline.moment.morePresent', { count, n: formatNumber(count) }));
  return `${clauses.join(t('timeline.moment.clauseSeparator'))}.`;
}

function describeAbsent(exposures: Exposure[], copy: Copy): string {
  const { t } = copy;
  const groups = groupByVersion(exposures, copy);
  const [repository = '', ...otherRepositories] = new Set(
    groups.flatMap(({ repositories }) => repositories),
  );
  const isOnePlace = otherRepositories.length === 0;
  const [first] = groups;

  if (first && groups.length === 1) {
    const { version } = first;
    return isOnePlace
      ? t('timeline.moment.versionAbsent', { version, repository })
      : t('timeline.moment.versionAbsentEverywhere', { version });
  }
  return isOnePlace
    ? t('timeline.moment.allAbsent', { repository })
    : t('timeline.moment.allAbsentEverywhere');
}

/** States in words what was true at one moment, for the readout and for screen readers. */
export function describeMoment(exposures: Exposure[], time: number, copy: Copy): string {
  const states = exposures.map((exposure) => getStateAt(toStay(exposure), time));
  const present = exposures.filter((_, index) => states[index] === 'present');

  if (present.length > 0) return describePresent(present, copy);
  if (states.includes('unread')) return copy.t('timeline.moment.unread');
  return describeAbsent(exposures, copy);
}
