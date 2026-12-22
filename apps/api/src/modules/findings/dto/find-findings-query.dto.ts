import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { SEVERITIES, type Severity } from '../entities/advisory.entity';
import { FINDING_STATUSES, type FindingStatus } from '../entities/finding.entity';

export const FINDING_ORDER_FIELDS = ['severity', 'firstDetectedAt', 'packageName'] as const;
export type FindingOrderField = (typeof FINDING_ORDER_FIELDS)[number];

export class FindFindingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: FINDING_STATUSES })
  @IsOptional()
  @IsIn(FINDING_STATUSES)
  status?: FindingStatus;

  @ApiPropertyOptional({ enum: SEVERITIES })
  @IsOptional()
  @IsIn(SEVERITIES)
  severity?: Severity;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  repositoryId?: string;

  @ApiPropertyOptional({ enum: FINDING_ORDER_FIELDS })
  @IsIn(FINDING_ORDER_FIELDS)
  orderBy: FindingOrderField = 'severity';

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';
}
