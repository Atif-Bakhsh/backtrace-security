import type { SelectQueryBuilder } from 'typeorm';
import type { Specification } from '../../../common/specifications/specification';
import type { FindFindingsQueryDto } from '../dto/find-findings-query.dto';
import type { FindingEntity } from '../entities/finding.entity';

type Filters = Pick<FindFindingsQueryDto, 'status' | 'severity' | 'repositoryId'>;

export class FilterFindingsSpecification implements Specification<FindingEntity> {
  constructor(private readonly filters: Filters) {}

  apply(query: SelectQueryBuilder<FindingEntity>): void {
    const { status, severity, repositoryId } = this.filters;
    if (status) query.andWhere('finding.status = :status', { status });
    if (severity) query.andWhere('advisory.severity = :severity', { severity });
    if (repositoryId) query.andWhere('repository.id = :repositoryId', { repositoryId });
  }
}
