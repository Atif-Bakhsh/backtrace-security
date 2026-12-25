import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { pageOf, type Page } from '../../common/dto/page.dto';
import { FindingEntity } from '../findings/entities/finding.entity';
import { toCommitRef, type CommitRef } from '../history/commit-ref';
import { PackageExposureEntity } from '../history/entities/package-exposure.entity';
import type { FindPackagesQueryDto } from './dto/find-packages-query.dto';
import { RepositoryValidator } from './repository.validator';

export type PresentPackage = {
  id: string;
  lockfilePath: string;
  packageName: string;
  version: string;
  isDirect: boolean | null;
  isDevOnly: boolean;
  introduced: CommitRef;
  introducedOnOrBefore: boolean;
  openFindingCount: number;
};

@Injectable()
export class PresentPackagesService {
  constructor(
    @InjectRepository(PackageExposureEntity)
    private readonly exposures: Repository<PackageExposureEntity>,
    @InjectRepository(FindingEntity)
    private readonly findings: Repository<FindingEntity>,
    private readonly validator: RepositoryValidator,
  ) {}

  async findAll(repositoryId: string, query: FindPackagesQueryDto): Promise<Page<PresentPackage>> {
    const repository = await this.validator.validateExists(repositoryId);
    const builder = this.exposures
      .createQueryBuilder('exposure')
      .innerJoinAndSelect('exposure.lockfile', 'lockfile')
      .innerJoinAndSelect('exposure.introducedCommit', 'commit')
      .where('lockfile.repositoryId = :repositoryId', { repositoryId })
      .andWhere('exposure.removedCommitId IS NULL');
    if (query.search) {
      builder.andWhere('strpos(lower(exposure.packageName), :search) > 0', {
        search: query.search.trim().toLowerCase(),
      });
    }
    const [exposures, total] = await builder
      .orderBy('exposure.packageName')
      .addOrderBy('exposure.version')
      .addOrderBy('exposure.id')
      .skip(query.offset)
      .take(query.limit)
      .getManyAndCount();

    const findingCounts = await this.countOpenFindings(exposures);
    const items = exposures.map((exposure) => ({
      id: exposure.id,
      lockfilePath: exposure.lockfile.path,
      packageName: exposure.packageName,
      version: exposure.version,
      isDirect: exposure.isDirect,
      isDevOnly: exposure.isDevOnly,
      introduced: toCommitRef(repository, exposure.introducedCommit),
      introducedOnOrBefore: exposure.introducedOnOrBefore,
      openFindingCount: findingCounts.get(keyOf(exposure)) ?? 0,
    }));
    return pageOf(items, total, query);
  }

  private async countOpenFindings(
    exposures: PackageExposureEntity[],
  ): Promise<Map<string, number>> {
    const findings = await this.findings.findBy({
      status: 'open',
      lockfileId: In([...new Set(exposures.map(({ lockfileId }) => lockfileId))]),
      packageName: In([...new Set(exposures.map(({ packageName }) => packageName))]),
    });
    const counts = new Map<string, number>();
    for (const finding of findings) {
      counts.set(keyOf(finding), (counts.get(keyOf(finding)) ?? 0) + 1);
    }
    return counts;
  }
}

function keyOf(item: { lockfileId: string; packageName: string; version: string }): string {
  return `${item.lockfileId} ${item.packageName}@${item.version}`;
}
