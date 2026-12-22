import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type RepositorySource = 'github' | 'demo';
export type RepositoryStatus = 'queued' | 'indexing' | 'ready' | 'failed';
export type IndexingFailureCode = 'REPOSITORY_NOT_ACCESSIBLE' | 'GIT_TIMEOUT' | 'INDEXING_FAILED';

/** A tracked git repository. Named to stay clear of TypeORM's own Repository. */
@Entity('repositories')
export class RepositoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: ['github', 'demo'], enumName: 'repository_source' })
  source: RepositorySource;

  @Column('text')
  owner: string;

  @Column('text')
  name: string;

  @Column('text', { name: 'default_branch', nullable: true })
  defaultBranch: string | null;

  @Column({
    type: 'enum',
    enum: ['queued', 'indexing', 'ready', 'failed'],
    enumName: 'repository_status',
    default: 'queued',
  })
  status: RepositoryStatus;

  @Column('text', { name: 'failure_code', nullable: true })
  failureCode: IndexingFailureCode | null;

  /** The commit the stored history was built from. */
  @Column('text', { name: 'head_sha', nullable: true })
  headSha: string | null;

  /** Lockfiles on the default branch now. */
  @Column('int', { name: 'lockfile_count', default: 0 })
  lockfileCount: number;

  @Column('int', { name: 'snapshot_count', default: 0 })
  snapshotCount: number;

  @Column('int', { name: 'skipped_snapshot_count', default: 0 })
  skippedSnapshotCount: number;

  @Column('boolean', { name: 'history_truncated', default: false })
  historyTruncated: boolean;

  @Column('boolean', { name: 'latest_snapshot_unreadable', default: false })
  latestSnapshotUnreadable: boolean;

  /** When stored history last changed. */
  @Column('timestamptz', { name: 'indexed_at', nullable: true })
  indexedAt: Date | null;

  /** When the default branch was last compared with stored history. */
  @Column('timestamptz', { name: 'checked_at', nullable: true })
  checkedAt: Date | null;

  @Column('timestamptz', { name: 'last_scanned_at', nullable: true })
  lastScannedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  get fullName(): string {
    return `${this.owner}/${this.name}`;
  }

  get url(): string | null {
    return this.source === 'github' ? `https://github.com/${this.fullName}` : null;
  }
}
