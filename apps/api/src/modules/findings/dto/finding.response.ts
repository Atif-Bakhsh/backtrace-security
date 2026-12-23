import {
  toRepositorySummary,
  type RepositorySummary,
} from '../../repositories/dto/repository.response';
import type { AdvisoryEntity, Severity } from '../entities/advisory.entity';
import type { FindingEntity, FindingStatus } from '../entities/finding.entity';

export type FindingResponse = {
  id: string;
  status: FindingStatus;
  repository: RepositorySummary;
  lockfilePath: string;
  packageName: string;
  version: string;
  fixedVersion: string | null;
  firstDetectedAt: string;
  lastDetectedAt: string;
  resolvedAt: string | null;
  advisory: Pick<
    AdvisoryEntity,
    'id' | 'aliases' | 'summary' | 'severity' | 'isMalware' | 'url'
  > & { publishedAt: string | null };
};

export type FindingsSummaryResponse = {
  open: Record<Severity, number> & { malware: number; total: number };
  lastScannedAt: string | null;
  /** Repositories with a history but no finished scan, which `lastScannedAt` cannot show. */
  unscannedRepositoryCount: number;
};

export function toFindingResponse({ advisory, ...finding }: FindingEntity): FindingResponse {
  return {
    id: finding.id,
    status: finding.status,
    repository: toRepositorySummary(finding.lockfile.repository),
    lockfilePath: finding.lockfile.path,
    packageName: finding.packageName,
    version: finding.version,
    fixedVersion: finding.fixedVersion,
    firstDetectedAt: finding.firstDetectedAt.toISOString(),
    lastDetectedAt: finding.lastDetectedAt.toISOString(),
    resolvedAt: finding.resolvedAt?.toISOString() ?? null,
    advisory: {
      id: advisory.id,
      aliases: advisory.aliases,
      summary: advisory.summary,
      severity: advisory.severity,
      isMalware: advisory.isMalware,
      publishedAt: advisory.publishedAt?.toISOString() ?? null,
      url: advisory.url,
    },
  };
}
