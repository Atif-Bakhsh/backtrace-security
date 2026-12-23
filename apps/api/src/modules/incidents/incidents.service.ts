import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { satisfies, validRange } from 'semver';
import { In, Repository } from 'typeorm';
import { AppError } from '../../common/errors/app-error';
import { PackageExposureEntity } from '../history/entities/package-exposure.entity';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { describeCoverage } from './coverage';
import type { IncidentSearchResponse } from './dto/incident-search.response';
import type { SearchIncidentQueryDto } from './dto/search-incident-query.dto';
import { toExposureResponses, verdictFor } from './exposure.mapper';

const MAX_SUGGESTIONS = 8;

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

    const packageName = await this.resolveName(query.package);
    const [repositories, exposures] = await Promise.all([
      this.repositories.find({ order: { owner: 'ASC', name: 'ASC' } }),
      this.findExposures(packageName, versionRange),
    ]);
    const matches = toExposureResponses(exposures);

    return {
      query: { packageName, versionRange },
      verdict: verdictFor(matches),
      coverage: describeCoverage(repositories),
      matches,
    };
  }

  async suggestPackages(prefix: string): Promise<string[]> {
    // `_` and `%` are wildcards to LIKE, and `_` is common in package names.
    const pattern = `${prefix.replace(/[\\%_]/g, '\\$&')}%`;
    const rows = await this.exposures.query<{ name: string }[]>(
      `SELECT DISTINCT package_name AS name FROM package_exposures
       WHERE package_name LIKE $1 OR package_name LIKE $2 ORDER BY name LIMIT $3`,
      [pattern, pattern.toLowerCase(), MAX_SUGGESTIONS],
    );
    return rows.map(({ name }) => name);
  }

  /** New npm names are lowercase, but some old ones are not, so what was typed is tried first. */
  private async resolveName(name: string): Promise<string> {
    const lowercase = name.toLowerCase();
    if (lowercase === name || (await this.exposures.existsBy({ packageName: name }))) return name;
    return lowercase;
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
