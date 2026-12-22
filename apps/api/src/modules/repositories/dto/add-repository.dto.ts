import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class AddRepositoryDto {
  @ApiProperty({ example: 'https://github.com/actions/checkout' })
  @IsString()
  @MaxLength(300)
  url: string;
}
