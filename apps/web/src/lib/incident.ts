import type { Copy } from '@/i18n/copy';
import type {
  Coverage,
  CoverageGap,
  CoverageGapReason,
  Exposure,
  IncidentSearchResult,
} from '@/lib/api/types';
import { isolate } from '@/lib/bidi';
import { formatDateTime, formatDuration, formatNumber, joinWords } from '@/lib/format';

const MAX_NAMED_REPOSITORIES = 3;

/** How a name is set apart from the sentence: isolated on a page, a code span in Markdown. */
type Quote = typeof isolate;

type VerdictMessage = {
  key: `search.verdict.${
    | 'nothingSearched'
    | 'noMatch'
    | 'present'
    | 'presentAnyVersion'
    | 'removed'
    | 'removedAnyVersion'}`;
  values: Record<string, string | number>;
};

function uniqueRepositories(exposures: Exposure[]): string[] {
  return [...new Set(exposures.map(({ repository }) => repository.fullName))];
}

export function describeQuery(
  { packageName, versionRange }: IncidentSearchResult['query'],
  { t, locale }: Copy,
  quote: Quote = isolate,
): string {
  if (versionRange) return quote(`${packageName} ${versionRange}`, locale);
  return t('search.anyVersion', { package: quote(packageName, locale) });
}

function describePlaces(repositories: string[], { t, locale }: Copy, quote: Quote): string {
  const count = repositories.length;
  if (count > MAX_NAMED_REPOSITORIES) {
    return t('search.verdict.manyPlaces', { count, n: formatNumber(count) });
  }
  return joinWords(
    repositories.map((name) => quote(name, locale)),
    locale,
  );
}

/** The message and its values, for `t.rich` on the page and `t.markup` in plain text. */
export function getVerdictMessage(
  result: IncidentSearchResult,
  copy: Copy,
  quote: Quote = isolate,
): VerdictMessage {
  const { query, verdict, coverage, matches } = result;
  const isAnyVersion = query.versionRange === null;

  if (verdict === 'no_match') {
    const count = coverage.repositoriesSearched;
    if (count === 0) return { key: 'search.verdict.nothingSearched', values: {} };
    return { key: 'search.verdict.noMatch', values: { count, n: formatNumber(count) } };
  }

  const names = {
    package: quote(query.packageName, copy.locale),
    query: describeQuery(query, copy, quote),
  };
  if (verdict === 'exposed') {
    const present = uniqueRepositories(matches.filter(({ status }) => status === 'present'));
    return {
      key: isAnyVersion ? 'search.verdict.presentAnyVersion' : 'search.verdict.present',
      values: { ...names, places: describePlaces(present, copy, quote) },
    };
  }

  const count = uniqueRepositories(matches).length;
  return {
    key: isAnyVersion ? 'search.verdict.removedAnyVersion' : 'search.verdict.removed',
    values: { ...names, count, n: formatNumber(count) },
  };
}

export function describeVerdict(
  result: IncidentSearchResult,
  copy: Copy,
  quote: Quote = isolate,
): string {
  const { key, values } = getVerdictMessage(result, copy, quote);
  return copy.t.markup(key, { ...values, answer: (chunks) => chunks });
}

/** Only then is "no match" good news, and only then is it shown in green. */
export function isComplete({ repositoriesSearched, repositoriesTotal, gaps }: Coverage): boolean {
  return repositoriesSearched > 0 && repositoriesSearched === repositoriesTotal && !gaps.length;
}

export function describeCoverage(coverage: Coverage, { t }: Copy): string {
  const count = coverage.repositoriesTotal;
  return t('search.coverage.searched', {
    searched: formatNumber(coverage.repositoriesSearched),
    count,
    n: formatNumber(count),
  });
}

export type RepositoryGaps = Omit<CoverageGap, 'reason'> & { reasons: CoverageGapReason[] };

export function groupGaps(gaps: CoverageGap[]): RepositoryGaps[] {
  const groups = new Map<string, RepositoryGaps>();
  for (const { reason, ...repository } of gaps) {
    const group = groups.get(repository.repositoryId) ?? { ...repository, reasons: [] };
    group.reasons.push(reason);
    groups.set(repository.repositoryId, group);
  }
  return [...groups.values()];
}

export function describeGaps(reasons: CoverageGapReason[], { t }: Copy): string {
  return reasons.map((reason) => t(`search.gap.${reason}`)).join(' ');
}

/** An arrival that may be earlier makes a stay longer; a removal that may be earlier, shorter. */
export function describeDuration(exposure: Exposure, copy: Copy): string {
  const { introducedOnOrBefore, removedOnOrBefore, exposedForSeconds } = exposure;
  const duration = formatDuration(exposedForSeconds, copy);
  if (introducedOnOrBefore && removedOnOrBefore) {
    return copy.t('common.duration.around', { duration });
  }
  if (introducedOnOrBefore) return copy.t('common.duration.atLeast', { duration });
  if (removedOnOrBefore) return copy.t('common.duration.upTo', { duration });
  return duration;
}

/** The API records how a package came in when it was introduced, not how it is used now. */
export function describeOrigin(
  { isDirect, dependencyPath }: Exposure,
  { t, locale }: Copy,
  quote: Quote = isolate,
): string {
  if (isDirect) return t('search.origin.direct');
  if (dependencyPath && dependencyPath.length > 1) {
    return quote(dependencyPath.join(' → '), locale);
  }
  if (isDirect === false) return t('search.origin.transitive');
  return t('search.origin.unrecorded');
}

export function getNextSteps(
  exposure: Exposure,
  { t, locale }: Copy,
  quote: Quote = isolate,
): string[] {
  const { introduced, removed, dependencyPath, isDirect } = exposure;
  const from = formatDateTime(introduced.committedAt, locale);

  if (removed) {
    const to = formatDateTime(removed.committedAt, locale);
    return [
      t('search.steps.checkWindow', { from, to }),
      t('search.steps.rotateWindow'),
      t('search.steps.rebuild'),
    ];
  }

  const version = quote(`${exposure.packageName} ${exposure.version}`, locale);
  const parent = isDirect ? undefined : dependencyPath?.at(-2);
  return [
    parent
      ? t('search.steps.removeParent', { parent: quote(parent, locale), version })
      : t('search.steps.removePackage', { version }),
    t('search.steps.rotate'),
    t('search.steps.checkSince', { from }),
  ];
}
