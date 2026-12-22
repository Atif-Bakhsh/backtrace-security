import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SearchIncidentQueryDto } from './dto/search-incident-query.dto';
import { IncidentsService } from './incidents.service';

@ApiTags('Incidents')
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidents: IncidentsService) {}

  @Get('search')
  @ApiOperation({ summary: 'Find when a package version was present, and what brought it in' })
  search(@Query() query: SearchIncidentQueryDto) {
    return this.incidents.search(query);
  }
}
