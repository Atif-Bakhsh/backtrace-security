import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CommitEntity } from './commit.entity';
import { LockfileEntity } from './lockfile.entity';

/** One continuous stay of a package version in a lockfile. */
@Entity('package_exposures')
export class PackageExposureEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'lockfile_id' })
  lockfileId: string;

  @ManyToOne(() => LockfileEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lockfile_id' })
  lockfile: LockfileEntity;

  @Column('text', { name: 'package_name' })
  packageName: string;

  @Column('text')
  version: string;

  @Column('boolean', { name: 'is_direct', nullable: true })
  isDirect: boolean | null;

  @Column('boolean', { name: 'is_dev_only' })
  isDevOnly: boolean;

  @Column('text', { name: 'dependency_path', array: true, nullable: true })
  dependencyPath: string[] | null;

  @Column('uuid', { name: 'introduced_commit_id' })
  introducedCommitId: string;

  @ManyToOne(() => CommitEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'introduced_commit_id' })
  introducedCommit: CommitEntity;

  @Column('boolean', { name: 'introduced_on_or_before' })
  introducedOnOrBefore: boolean;

  @Column('uuid', { name: 'removed_commit_id', nullable: true })
  removedCommitId: string | null;

  @ManyToOne(() => CommitEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'removed_commit_id' })
  removedCommit: CommitEntity | null;

  @Column('boolean', { name: 'removed_on_or_before' })
  removedOnOrBefore: boolean;
}
