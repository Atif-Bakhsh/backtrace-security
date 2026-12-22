import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PackageExposureEntity } from '../history/entities/package-exposure.entity';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { describeCoverage } from './coverage';
import type { Coverage, ExposureResponse, Verdict } from './dto/incident-search.response';
import { toExposureResponses, verdictFor } from './exposure.mapper';
import { KNOWN_ATTACKS, type KnownAttack } from './known-attacks';

export type KnownAttackResponse = KnownAttack & {
  advisoryUrl: string;
  verdict: Verdict;
  exposures: ExposureResponse[];
};

@Injectable()
export class KnownAttacksService {
  constructor(
    @InjectRepository(PackageExposureEntity)
    private readonly exposures: Repository<PackageExposureEntity>,
    @InjectRepository(RepositoryEntity)
    private readonly repositories: Repository<RepositoryEntity>,
  ) {}

  async findAll(): Promise<{ items: KnownAttackResponse[]; coverage: Coverage }> {
    const targets = KNOWN_ATTACKS.flatMap(({ packages }) => packages);
    const [repositories, found] = await Promise.all([
      this.repositories.find(),
      this.exposures.find({
        where: targets.map(({ name, versions }) => ({
          packageName: name,
          version: In(versions),
        })),
        relations: { lockfile: { repository: true }, introducedCommit: true, removedCommit: true },
      }),
    ]);

    const items = KNOWN_ATTACKS.map((attack) => {
      const names = new Set(attack.packages.map(({ name }) => name));
      const exposures = toExposureResponses(
        found.filter(({ packageName }) => names.has(packageName)),
      );
      return {
        ...attack,
        advisoryUrl: `https://osv.dev/vulnerability/${attack.advisoryId}`,
        verdict: verdictFor(exposures),
        exposures,
      };
    });
    return { items, coverage: describeCoverage(repositories) };
  }
}
