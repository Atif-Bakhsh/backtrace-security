import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { satisfies, validRange } from 'semver';
import { In, Repository } from 'typeorm';
import { AppError } from '../../common/errors/app-error';
import { toCommitRef } from '../history/commit-ref';
import { PackageExposureEntity } from '../history/entities/package-exposure.entity';
import { toRepositorySummary } from '../repositories/dto/repository.response';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { describeCoverage } from './coverage';
import type {
  ExposureResponse,
  IncidentSearchResponse,
  Verdict,
} from './dto/incident-search.response';
import type { SearchIncidentQueryDto } from './dto/search-incident-query.dto';

@Injectable()
export class IncidentsService {
  constructor(
    @InjectRepository(PackageExposureEntity)
    private readonly exposures: Repository<PackageExposureEntity>,
    @InjectRepository(RepositoryEntity)
    private readonly repositories: Repository<RepositoryEntity>,
  ) {}

  async search(query: SearchIncidentQueryDto): Promise<IncidentSearchResponse> {
    const versionRange = query.version || null;
    if (versionRange && validRange(versionRange) === null) {
      throw new AppError(
        'INVALID_VERSION_RANGE',
        'Enter a version such as 4.4.2, or a range such as ">=4.4.0 <4.4.3".',
        HttpStatus.BAD_REQUEST,
      );
    }

    const now = new Date();
    const [repositories, exposures] = await Promise.all([
      this.repositories.find({ order: { owner: 'ASC', name: 'ASC' } }),
      this.findExposures(query.package, versionRange),
    ]);
    const matches = exposures.map((exposure) => toExposureResponse(exposure, now)).sort(byUrgency);

    return {
      query: { packageName: query.package, versionRange },
      verdict: verdictFor(matches),
      coverage: describeCoverage(repositories),
      matches,
    };
  }

  /** Postgres does not understand npm ranges, so versions are narrowed down here first. */
  private async findExposures(
    packageName: string,
    versionRange: string | null,
  ): Promise<PackageExposureEntity[]> {
    const known = await this.exposures
      .createQueryBuilder('exposure')
      .select('DISTINCT exposure.version', 'version')
      .where({ packageName })
      .getRawMany<{ version: string }>();
    const versions = known
      .map(({ version }) => version)
      .filter((version) => matchesRange(version, versionRange));
    if (versions.length === 0) return [];

    return this.exposures.find({
      where: { packageName, version: In(versions) },
      relations: { lockfile: { repository: true }, introducedCommit: true, removedCommit: true },
    });
  }
}

function matchesRange(version: string, range: string | null): boolean {
  // Attackers have used prerelease versions, so a range must not silently leave them out.
  return range === null || satisfies(version, range, { includePrerelease: true });
}

function toExposureResponse(exposure: PackageExposureEntity, now: Date): ExposureResponse {
  const { lockfile, introducedCommit, removedCommit } = exposure;
  const { repository } = lockfile;
  const endedAt = removedCommit?.committedAt ?? now;
  // Commit dates are set by the author's computer and can run backwards.
  const elapsedMs = Math.max(0, endedAt.getTime() - introducedCommit.committedAt.getTime());

  return {
    id: exposure.id,
    repository: toRepositorySummary(repository),
    lockfilePath: lockfile.path,
    packageName: exposure.packageName,
    version: exposure.version,
    isDirect: exposure.isDirect,
    isDevOnly: exposure.isDevOnly,
    dependencyPath: exposure.dependencyPath,
    introduced: toCommitRef(repository, introducedCommit),
    introducedOnOrBefore: exposure.introducedOnOrBefore,
    removed: removedCommit && toCommitRef(repository, removedCommit),
    removedOnOrBefore: exposure.removedOnOrBefore,
    status: removedCommit ? 'removed' : 'present',
    exposedForSeconds: Math.round(elapsedMs / 1000),
  };
}

function byUrgency(a: ExposureResponse, b: ExposureResponse): number {
  return (
    Number(b.status === 'present') - Number(a.status === 'present') ||
    b.introduced.committedAt.localeCompare(a.introduced.committedAt) ||
    a.id.localeCompare(b.id)
  );
}

function verdictFor(matches: ExposureResponse[]): Verdict {
  if (matches.length === 0) return 'no_match';
  return matches.some(({ status }) => status === 'present') ? 'exposed' : 'previously_exposed';
}
