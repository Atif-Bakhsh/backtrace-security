import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppError } from '../../common/errors/app-error';
import type { Environment } from '../../config/environment';
import { ENVIRONMENT } from '../../config/environment.module';
import { GitCommandError, GitTimeoutError } from '../history/git/git-client';
import { GitWorkspace } from '../history/git/git-workspace';
import { RepositoryEntity } from './entities/repository.entity';
import { parseGithubUrl, type GithubRepositoryName } from './github-url';

@Injectable()
export class RepositoryValidator {
  constructor(
    @InjectRepository(RepositoryEntity)
    private readonly repositories: Repository<RepositoryEntity>,
    private readonly workspace: GitWorkspace,
    @Inject(ENVIRONMENT) private readonly environment: Environment,
  ) {}

  validateUrl(url: string): GithubRepositoryName {
    const name = parseGithubUrl(url);
    if (name) return name;
    throw new AppError(
      'INVALID_REPOSITORY_URL',
      'Enter a GitHub repository, such as https://github.com/owner/name.',
      HttpStatus.BAD_REQUEST,
    );
  }

  async validateExists(id: string): Promise<RepositoryEntity> {
    const repository = await this.repositories.findOneBy({ id });
    if (repository) return repository;
    throw new AppError(
      'REPOSITORY_NOT_FOUND',
      'That repository does not exist.',
      HttpStatus.NOT_FOUND,
    );
  }

  /** Catches typing mistakes and private repositories before anything is stored. */
  async validateAccessible(repository: RepositoryEntity): Promise<void> {
    try {
      await this.workspace.readHead(repository);
    } catch (error) {
      if (!(error instanceof GitCommandError || error instanceof GitTimeoutError)) throw error;
      throw new AppError(
        'REPOSITORY_NOT_ACCESSIBLE',
        `Could not read ${repository.fullName}. Check the name, and that the repository is public.`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }

  async validateCapacity(): Promise<void> {
    if ((await this.repositories.count()) < this.environment.maxRepositories) return;
    throw new AppError(
      'REPOSITORY_LIMIT_REACHED',
      `This instance is limited to ${this.environment.maxRepositories} repositories.`,
      HttpStatus.CONFLICT,
    );
  }
}
