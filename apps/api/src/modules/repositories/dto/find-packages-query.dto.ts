import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class FindPackagesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'lint', description: 'Part of a package name' })
  @IsOptional()
  @IsString()
  @MaxLength(214, { message: 'The package name is too long.' })
  search?: string;
}
