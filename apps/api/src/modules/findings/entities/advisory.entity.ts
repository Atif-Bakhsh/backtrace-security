import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { AffectedPackage } from '../osv/osv.types';

/** Least to most severe, matching the order of the database enum so it can be sorted. */
export const SEVERITIES = ['unknown', 'low', 'moderate', 'high', 'critical'] as const;
export type Severity = (typeof SEVERITIES)[number];

@Entity('advisories')
export class AdvisoryEntity {
  /** The OSV identifier, such as GHSA-4x49-vf9v-38px. */
  @PrimaryColumn('text')
  id: string;

  @Column('text', { array: true })
  aliases: string[];

  @Column('text')
  summary: string;

  @Column({ type: 'enum', enum: SEVERITIES, enumName: 'advisory_severity' })
  severity: Severity;

  @Column('boolean', { name: 'is_malware' })
  isMalware: boolean;

  @Column('jsonb')
  affected: AffectedPackage[];

  @Column('timestamptz', { name: 'published_at', nullable: true })
  publishedAt: Date | null;

  @Column('text', { name: 'osv_modified' })
  osvModified: string;

  get url(): string {
    return `https://osv.dev/vulnerability/${this.id}`;
  }
}
