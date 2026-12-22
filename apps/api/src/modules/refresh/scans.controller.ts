import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { RefreshService } from './refresh.service';

@ApiTags('Scans')
@Controller('scans')
export class ScansController {
  constructor(private readonly refreshService: RefreshService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Refresh every repository and check it against OSV now' })
  async start() {
    await this.refreshService.refreshAll();
    return { status: 'queued' };
  }
}
