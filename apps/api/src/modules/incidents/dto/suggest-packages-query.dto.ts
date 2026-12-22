import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class SuggestPackagesQueryDto {
  @ApiProperty({ example: 'deb' })
  @IsString()
  @Length(1, 214, { message: 'Enter the start of a package name.' })
  prefix: string;
}
