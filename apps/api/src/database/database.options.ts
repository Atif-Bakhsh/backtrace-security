import type { DataSourceOptions } from 'typeorm';
import { AdvisoryEntity } from '../modules/findings/entities/advisory.entity';
import { FindingEntity } from '../modules/findings/entities/finding.entity';
import { CommitEntity } from '../modules/history/entities/commit.entity';
import { LockfileEntity } from '../modules/history/entities/lockfile.entity';
import { PackageExposureEntity } from '../modules/history/entities/package-exposure.entity';
import { RepositoryEntity } from '../modules/repositories/entities/repository.entity';
import { CreateSchema1798000000000 } from './migrations/1798000000000-create-schema';
import { AddPackagePrefixIndex1798100000000 } from './migrations/1798100000000-add-package-prefix-index';

export function databaseOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: [
      RepositoryEntity,
      LockfileEntity,
      CommitEntity,
      PackageExposureEntity,
      AdvisoryEntity,
      FindingEntity,
    ],
    migrations: [CreateSchema1798000000000, AddPackagePrefixIndex1798100000000],
  };
}
