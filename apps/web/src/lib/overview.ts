import type { Copy } from '@/i18n/copy';
import type {
  Exposure,
  Finding,
  KnownAttack,
  KnownAttacks,
  PackageVersion,
  RepositoryRef,
  Verdict,
} from '@/lib/api/types';
import { formatNumber } from '@/lib/format';
import { isComplete } from '@/lib/incident';

export type OverviewSummary = {
  verdict: Verdict | 'not_searched' | 'incomplete';
  headline: string;
  note: string;
};

/** Answers "are we okay?" in one sentence, and says how far that answer reaches. */
export function summarizeAttacks({ items, coverage }: KnownAttacks, copy: Copy): OverviewSummary {
  const { t } = copy;
  const note = describeCoverage(coverage, copy);
  if (coverage.repositoriesSearched === 0) {
    return { verdict: 'not_searched', headline: t('overview.headline.nothingSearched'), note };
  }

  const countOf = (verdict: Verdict) => items.filter((attack) => attack.verdict === verdict).length;
  const present = countOf('exposed');
  if (present > 0) {
    const values = { count: present, n: formatNumber(present) };
    return { verdict: 'exposed', headline: t('overview.headline.present', values), note };
  }
  const past = countOf('previously_exposed');
  if (past > 0) {
    const values = { count: past, n: formatNumber(past) };
    return { verdict: 'previously_exposed', headline: t('overview.headline.past', values), note };
  }
  const headline = t('overview.headline.none', { n: formatNumber(items.length) });
  return { verdict: isComplete(coverage) ? 'no_match' : 'incomplete', headline, note };
}

function describeCoverage(coverage: KnownAttacks['coverage'], { t }: Copy): string {
  const { repositoriesSearched: searched, repositoriesTotal: total, gaps } = coverage;
  if (searched === 0) return t('overview.coverage.waiting');

  const n = formatNumber(total);
  const withGaps = new Set(gaps.map(({ repositoryId }) => repositoryId)).size;
  return [
    searched === total
      ? t('overview.coverage.all', { count: total, n })
      : t('overview.coverage.some', { searched: formatNumber(searched), n }),
    withGaps > 0
      ? t('overview.coverage.gaps', { count: withGaps, n: formatNumber(withGaps) })
      : t('overview.coverage.noGaps'),
    t('overview.coverage.notProof'),
  ].join(' ');
}

export type VersionMatch = PackageVersion & {
  repositories: (RepositoryRef & { isPresent: boolean })[];
};

/** One entry per package version, however many repositories and lockfiles it reached. */
export function groupByVersion(exposures: Exposure[]): VersionMatch[] {
  const matches = new Map<string, VersionMatch>();
  for (const { packageName, version, repository, status } of exposures) {
    const isPresent = status === 'present';
    const key = `${packageName}@${version}`;
    const match = matches.get(key) ?? { packageName, version, repositories: [] };
    const known = match.repositories.find(({ id }) => id === repository.id);
    if (known) known.isPresent ||= isPresent;
    else match.repositories.push({ ...repository, isPresent });
    matches.set(key, match);
  }
  return [...matches.values()];
}

/** The attacks that reached one repository, judged by that repository alone. */
export function attacksInRepository(attacks: KnownAttack[], repositoryId: string): KnownAttack[] {
  return attacks.flatMap((attack) => {
    const exposures = attack.exposures.filter(({ repository }) => repository.id === repositoryId);
    if (exposures.length === 0) return [];
    const isPresent = exposures.some(({ status }) => status === 'present');
    return [{ ...attack, exposures, verdict: isPresent ? 'exposed' : 'previously_exposed' }];
  });
}

/** One finding per affected version, as several advisories often describe the same problem. */
export function mostSevere(findings: Finding[], limit: number): Finding[] {
  const byVersion = new Map<string, Finding>();
  for (const finding of findings) {
    const key = [finding.repository.id, finding.packageName, finding.version].join('\n');
    if (!byVersion.has(key)) byVersion.set(key, finding);
  }
  return [...byVersion.values()].slice(0, limit);
}
