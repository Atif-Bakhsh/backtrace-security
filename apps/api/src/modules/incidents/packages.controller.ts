import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SuggestPackagesQueryDto } from './dto/suggest-packages-query.dto';
import { IncidentsService } from './incidents.service';

@ApiTags('Incidents')
@Controller('packages')
export class PackagesController {
  constructor(private readonly incidents: IncidentsService) {}

  @Get()
  @ApiOperation({ summary: 'Suggest package names seen in any lockfile' })
  async suggest(@Query() { prefix }: SuggestPackagesQueryDto) {
    return { items: await this.incidents.suggestPackages(prefix) };
  }
}
