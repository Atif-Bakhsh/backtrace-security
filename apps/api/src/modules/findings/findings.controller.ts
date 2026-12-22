import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { FindFindingsQueryDto } from './dto/find-findings-query.dto';
import { FindingsService } from './findings.service';

@ApiTags('Findings')
@Controller('findings')
export class FindingsController {
  constructor(private readonly findings: FindingsService) {}

  @Get()
  @ApiOperation({ summary: 'List known vulnerabilities and malware found by the daily scan' })
  findAll(@Query() query: FindFindingsQueryDto) {
    return this.findings.findAll(query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Count open findings by severity' })
  summarize() {
    return this.findings.summarize();
  }
}
