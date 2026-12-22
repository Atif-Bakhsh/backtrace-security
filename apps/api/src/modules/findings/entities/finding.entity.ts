import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LockfileEntity } from '../../history/entities/lockfile.entity';
import { AdvisoryEntity } from './advisory.entity';

export const FINDING_STATUSES = ['open', 'resolved'] as const;
export type FindingStatus = (typeof FINDING_STATUSES)[number];

/** An advisory that applies to a package version currently in a lockfile. */
@Entity('findings')
export class FindingEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'lockfile_id' })
  lockfileId: string;

  @ManyToOne(() => LockfileEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lockfile_id' })
  lockfile: LockfileEntity;

  @Column('text', { name: 'advisory_id' })
  advisoryId: string;

  @ManyToOne(() => AdvisoryEntity)
  @JoinColumn({ name: 'advisory_id' })
  advisory: AdvisoryEntity;

  @Column('text', { name: 'package_name' })
  packageName: string;

  @Column('text')
  version: string;

  @Column('text', { name: 'fixed_version', nullable: true })
  fixedVersion: string | null;

  @Column({ type: 'enum', enum: FINDING_STATUSES, enumName: 'finding_status' })
  status: FindingStatus;

  @Column('timestamptz', { name: 'first_detected_at' })
  firstDetectedAt: Date;

  @Column('timestamptz', { name: 'last_detected_at' })
  lastDetectedAt: Date;

  @Column('timestamptz', { name: 'resolved_at', nullable: true })
  resolvedAt: Date | null;
}
