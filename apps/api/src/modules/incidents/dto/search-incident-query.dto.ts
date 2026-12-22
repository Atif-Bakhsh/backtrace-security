import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class SearchIncidentQueryDto {
  @ApiProperty({ example: 'debug' })
  @Transform(trim)
  @IsString()
  @MaxLength(214, { message: 'npm package names have at most 214 characters.' })
  @Matches(/^(?:@[\w.~-]+\/)?[\w.~-]+$/, { message: 'Enter an npm package name, such as debug.' })
  package: string;

  @ApiPropertyOptional({ example: '4.4.2', description: 'A version or any npm range' })
  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'The version range is too long.' })
  version?: string;
}
