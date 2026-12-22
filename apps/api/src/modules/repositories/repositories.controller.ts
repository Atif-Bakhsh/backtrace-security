import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { DependencyChangesService } from './dependency-changes.service';
import { AddRepositoryDto } from './dto/add-repository.dto';
import { FindPackagesQueryDto } from './dto/find-packages-query.dto';
import { PresentPackagesService } from './present-packages.service';
import { RepositoriesService } from './repositories.service';

@ApiTags('Repositories')
@Controller('repositories')
export class RepositoriesController {
  constructor(
    private readonly repositories: RepositoriesService,
    private readonly dependencyChanges: DependencyChangesService,
    private readonly presentPackages: PresentPackagesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List tracked repositories' })
  async findAll() {
    return { items: await this.repositories.findAll() };
  }

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Track a public GitHub repository and index it in the background' })
  add(@Body() body: AddRepositoryDto) {
    return this.repositories.add(body);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one repository' })
  findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.repositories.findById(id);
  }

  @Get(':id/changes')
  @ApiOperation({ summary: 'List commits that added or removed package versions, newest first' })
  findChanges(@Param('id', ParseUUIDPipe) id: string, @Query() pagination: PaginationQueryDto) {
    return this.dependencyChanges.findAll(id, pagination);
  }

  @Get(':id/packages')
  @ApiOperation({ summary: 'List the package versions in the current lockfiles, by name' })
  findPackages(@Param('id', ParseUUIDPipe) id: string, @Query() query: FindPackagesQueryDto) {
    return this.presentPackages.findAll(id, query);
  }
}
