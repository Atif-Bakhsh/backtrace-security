import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { PRINTABLE } from '../../../common/dto/patterns';

export class FindPackagesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'lint', description: 'Part of a package name' })
  @IsOptional()
  @IsString()
  @MaxLength(214, { message: 'The package name is too long.' })
  @Matches(PRINTABLE, { message: 'Enter part of a package name.' })
  search?: string;
}
