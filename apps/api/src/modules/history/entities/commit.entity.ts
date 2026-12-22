import { Column, Entity, PrimaryColumn } from 'typeorm';

/** A commit on the default branch that changed at least one lockfile. */
@Entity('commits')
export class CommitEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column('uuid', { name: 'repository_id' })
  repositoryId: string;

  @Column('text')
  sha: string;

  /** Order on the default branch. Commit dates are not reliable for ordering. */
  @Column('int')
  position: number;

  @Column('timestamptz', { name: 'committed_at' })
  committedAt: Date;

  @Column('text', { name: 'author_name' })
  authorName: string;

  @Column('text')
  subject: string;

  @Column('int', { name: 'pull_request_number', nullable: true })
  pullRequestNumber: number | null;
}
