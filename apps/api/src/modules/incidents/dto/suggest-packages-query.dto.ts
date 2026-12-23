import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches } from 'class-validator';
import { PRINTABLE } from '../../../common/dto/patterns';

export class SuggestPackagesQueryDto {
  @ApiProperty({ example: 'deb' })
  @IsString()
  @Length(1, 214, { message: 'Enter the start of a package name.' })
  @Matches(PRINTABLE, { message: 'Enter the start of a package name.' })
  prefix: string;
}
