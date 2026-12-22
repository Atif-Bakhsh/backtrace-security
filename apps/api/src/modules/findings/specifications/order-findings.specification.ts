import type { SelectQueryBuilder } from 'typeorm';
import type { Specification } from '../../../common/specifications/specification';
import type { FindFindingsQueryDto, FindingOrderField } from '../dto/find-findings-query.dto';
import type { FindingEntity } from '../entities/finding.entity';

const COLUMNS: Record<FindingOrderField, string> = {
  severity: 'advisory.severity',
  firstDetectedAt: 'finding.firstDetectedAt',
  packageName: 'finding.packageName',
};

export class OrderFindingsSpecification implements Specification<FindingEntity> {
  constructor(private readonly ordering: Pick<FindFindingsQueryDto, 'orderBy' | 'order'>) {}

  apply(query: SelectQueryBuilder<FindingEntity>): void {
    const direction = this.ordering.order === 'asc' ? 'ASC' : 'DESC';
    query.orderBy(COLUMNS[this.ordering.orderBy], direction);
    // Malware leads its severity group.
    if (this.ordering.orderBy === 'severity') query.addOrderBy('advisory.isMalware', direction);
    // Ties need a fixed order, or rows can repeat or vanish between pages.
    query.addOrderBy('finding.id', 'ASC');
  }
}
