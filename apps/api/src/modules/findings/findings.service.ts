import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { pageOf, type Page } from '../../common/dto/page.dto';
import { applySpecifications } from '../../common/specifications/specification';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import type { FindFindingsQueryDto } from './dto/find-findings-query.dto';
import {
  toFindingResponse,
  type FindingResponse,
  type FindingsSummaryResponse,
} from './dto/finding.response';
import type { Severity } from './entities/advisory.entity';
import { FindingEntity } from './entities/finding.entity';
import { FilterFindingsSpecification } from './specifications/filter-findings.specification';
import { OrderFindingsSpecification } from './specifications/order-findings.specification';

@Injectable()
export class FindingsService {
  constructor(
    @InjectRepository(FindingEntity)
    private readonly findings: Repository<FindingEntity>,
    @InjectRepository(RepositoryEntity)
    private readonly repositories: Repository<RepositoryEntity>,
  ) {}

  async findAll(query: FindFindingsQueryDto): Promise<Page<FindingResponse>> {
    const findings = this.findings
      .createQueryBuilder('finding')
      .innerJoinAndSelect('finding.advisory', 'advisory')
      .innerJoinAndSelect('finding.lockfile', 'lockfile')
      .innerJoinAndSelect('lockfile.repository', 'repository');

    const [items, total] = await applySpecifications(findings, [
      new FilterFindingsSpecification(query),
      new OrderFindingsSpecification(query),
    ])
      .skip(query.offset)
      .take(query.limit)
      .getManyAndCount();
    return pageOf(items.map(toFindingResponse), total, query);
  }

  async summarize(): Promise<FindingsSummaryResponse> {
    const [counts, scans] = await Promise.all([
      this.findings
        .createQueryBuilder('finding')
        .innerJoin('finding.advisory', 'advisory')
        .select('advisory.severity', 'severity')
        .addSelect('count(*)::int', 'count')
        .addSelect('count(*) FILTER (WHERE advisory.isMalware)::int', 'malware')
        .where({ status: 'open' })
        .groupBy('advisory.severity')
        .getRawMany<{ severity: Severity; count: number; malware: number }>(),
      // The oldest one, so a single recent scan cannot hide a stale repository.
      this.repositories
        .createQueryBuilder('repository')
        .select('min(repository.lastScannedAt)', 'lastScannedAt')
        .addSelect('count(*) FILTER (WHERE repository.lastScannedAt IS NULL)::int', 'unscanned')
        .where('repository.indexedAt IS NOT NULL')
        .getRawOne<{ lastScannedAt: Date | null; unscanned: number }>(),
    ]);

    const open = { critical: 0, high: 0, moderate: 0, low: 0, unknown: 0, malware: 0, total: 0 };
    for (const { severity, count, malware } of counts) {
      open[severity] = count;
      open.malware += malware;
      open.total += count;
    }
    return {
      open,
      lastScannedAt: scans?.lastScannedAt?.toISOString() ?? null,
      unscannedRepositoryCount: scans?.unscanned ?? 0,
    };
  }
}
