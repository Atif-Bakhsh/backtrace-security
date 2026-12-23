import type { Copy } from '@/i18n/copy';
import type { Locale } from '@/i18n/routing';
import type { CommitRef, Exposure, IncidentSearchResult } from '@/lib/api/types';
import { isolate } from '@/lib/bidi';
import { formatDateTime } from '@/lib/format';
import {
  describeCoverage,
  describeDuration,
  describeGaps,
  describeOrigin,
  describeQuery,
  describeVerdict,
  getNextSteps,
  groupGaps,
} from '@/lib/incident';

const item = (label: string, value: string) => `- **${label}:** ${value}`;

/** Names come from other people's repositories, so they must not be able to leave the code span. */
const code = (text: string, locale: Locale) =>
  isolate(`\`${text.replaceAll('`', '').replace(/\s+/g, ' ')}\``, locale);

function describeCommit(commit: CommitRef, isOnOrBefore: boolean, { t, locale }: Copy): string {
  const { committedAt, pullRequest, shortSha } = commit;
  const date = formatDateTime(committedAt, locale);
  const label = pullRequest
    ? t('common.commit.pullRequest', { number: String(pullRequest.number) })
    : t('common.commit.commit', { sha: shortSha });
  const url = pullRequest?.url ?? commit.url;
  return [
    isOnOrBefore ? t('search.detail.onOrBefore', { date }) : date,
    isolate(url ? `[${label}](${url})` : label, locale),
  ].join(' · ');
}

function describeMatch(exposure: Exposure, copy: Copy): string {
  const { t, locale } = copy;
  const { repository, packageName, version, introduced, removed, lockfilePath } = exposure;
  const facts = [
    item(t('search.report.status'), t(removed ? 'search.detail.removed' : 'search.detail.present')),
    item(
      t('search.detail.introduced'),
      describeCommit(introduced, exposure.introducedOnOrBefore, copy),
    ),
    item(
      t('search.detail.removed'),
      removed
        ? describeCommit(removed, exposure.removedOnOrBefore, copy)
        : t('search.detail.notRemoved'),
    ),
    item(t('search.detail.duration'), describeDuration(exposure, copy)),
    item(t('search.detail.origin'), describeOrigin(exposure, copy, code)),
    item(t('search.detail.lockfile'), code(lockfilePath, locale)),
  ];
  const steps = getNextSteps(exposure, copy, code).map((step, index) => `${index + 1}. ${step}`);

  return [
    `### ${code(repository.fullName, locale)} · ${code(`${packageName} ${version}`, locale)}`,
    facts.join('\n'),
    `**${t('search.detail.steps')}**`,
    steps.join('\n'),
  ].join('\n\n');
}

/** A search result as Markdown, to paste into an issue or an incident channel. */
export function buildReport(result: IncidentSearchResult, searchedAt: number, copy: Copy): string {
  const { t, locale } = copy;
  const { query, coverage, matches } = result;
  const { packageName, versionRange } = query;
  const searchedFor = versionRange
    ? code(`${packageName} ${versionRange}`, locale)
    : t('search.anyVersion', { package: code(packageName, locale) });
  const gaps = groupGaps(coverage.gaps).map(
    ({ fullName, reasons }) => `- ${code(fullName, locale)}: ${describeGaps(reasons, copy)}`,
  );

  const summary = [
    item(t('search.report.searchedFor'), searchedFor),
    item(t('search.report.searchedAt'), formatDateTime(searchedAt, locale)),
    item(t('search.report.coverage'), describeCoverage(coverage, copy)),
  ];
  if (coverage.checkedAt) {
    summary.push(item(t('search.report.checkedAt'), formatDateTime(coverage.checkedAt, locale)));
  }

  const sections = [
    `# ${t('search.report.title', { query: describeQuery(query, copy, code) })}`,
    `**${describeVerdict(result, copy, code)}**`,
    summary.join('\n'),
    `## ${t('search.report.gaps')}`,
    gaps.length > 0 ? gaps.join('\n') : t('search.coverage.complete'),
  ];
  if (matches.length > 0) {
    sections.push(
      `## ${t('search.matches.heading')}`,
      ...matches.map((exposure) => describeMatch(exposure, copy)),
    );
  }
  sections.push(
    `## ${t('search.report.limits')}`,
    t(matches.length > 0 ? 'search.caveat.match' : 'search.caveat.noMatch'),
  );
  return `${sections.join('\n\n')}\n`;
}
