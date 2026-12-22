import { Injectable } from '@nestjs/common';
import { DataSource, In, type EntityManager } from 'typeorm';
import { PackageExposureEntity } from '../history/entities/package-exposure.entity';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { AdvisoryEntity } from './entities/advisory.entity';
import {
  fixedVersionFor,
  toAdvisoryRecord,
  withoutDuplicates,
  type AdvisoryRecord,
} from './osv/advisory.mapper';
import { OsvClient } from './osv/osv.client';
import type { OsvMatch, PackageVersion } from './osv/osv.types';

type PresentPackage = PackageVersion & { lockfileId: string };
type DetectedFinding = {
  lockfile_id: string;
  advisory_id: string;
  package_name: string;
  version: string;
  fixed_version: string | null;
};

@Injectable()
export class AdvisoryScanService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly osv: OsvClient,
  ) {}

  /**
   * Compares what a repository uses now with OSV. Every request happens before the first
   * write, so a failure part way leaves existing findings untouched instead of resolving them.
   */
  async scan(repositoryId: string): Promise<void> {
    const present = await this.findPresentPackages(repositoryId);
    const packages = uniquePackages(present);
    const matches = await this.osv.findMatches(packages);
    const advisories = await this.loadAdvisories(matches.flat());

    const advisoriesByPackage = new Map(
      packages.map((target, index) => [
        keyOf(target),
        withoutDuplicates((matches[index] ?? []).flatMap(({ id }) => advisories.get(id) ?? [])),
      ]),
    );
    const detected = present.flatMap((target) =>
      (advisoriesByPackage.get(keyOf(target)) ?? []).map((advisory) => ({
        lockfile_id: target.lockfileId,
        advisory_id: advisory.id,
        package_name: target.packageName,
        version: target.version,
        fixed_version: fixedVersionFor(advisory, target.packageName, target.version),
      })),
    );

    await this.dataSource.transaction(async (manager) => {
      // A fixed order keeps two repositories scanned at once from deadlocking on shared rows.
      const inOrder = [...advisories.values()].sort((a, b) => a.id.localeCompare(b.id));
      await manager.upsert(AdvisoryEntity, inOrder, ['id']);
      await this.saveFindings(manager, repositoryId, detected);
      await manager.update(RepositoryEntity, repositoryId, { lastScannedAt: new Date() });
    });
  }

  private async findPresentPackages(repositoryId: string): Promise<PresentPackage[]> {
    return this.dataSource
      .createQueryBuilder(PackageExposureEntity, 'exposure')
      .innerJoin('exposure.lockfile', 'lockfile')
      .select('exposure.lockfileId', 'lockfileId')
      .addSelect('exposure.packageName', 'packageName')
      .addSelect('exposure.version', 'version')
      .where('lockfile.repositoryId = :repositoryId', { repositoryId })
      .andWhere('exposure.removedCommitId IS NULL')
      .getRawMany<PresentPackage>();
  }

  /** Downloads only advisories that are new or have changed since they were stored. */
  private async loadAdvisories(matches: OsvMatch[]): Promise<Map<string, AdvisoryRecord>> {
    const modifiedById = new Map(matches.map(({ id, modified }) => [id, modified]));
    const stored = await this.dataSource
      .getRepository(AdvisoryEntity)
      .findBy({ id: In([...modifiedById.keys()]) });
    const current = stored.filter(({ id, osvModified }) => modifiedById.get(id) === osvModified);
    const known = new Set(current.map(({ id }) => id));

    const downloaded = await this.osv.getAdvisories(
      [...modifiedById.keys()].filter((id) => !known.has(id)),
    );
    const active = downloaded
      .filter(({ withdrawn }) => !withdrawn)
      .map((advisory) => toAdvisoryRecord(advisory, modifiedById.get(advisory.id) ?? ''));
    return new Map([...current, ...active].map((advisory) => [advisory.id, advisory]));
  }

  private async saveFindings(
    manager: EntityManager,
    repositoryId: string,
    detected: DetectedFinding[],
  ): Promise<void> {
    const rows = JSON.stringify(detected);
    await manager.query(
      `INSERT INTO findings (
         lockfile_id, advisory_id, package_name, version, fixed_version,
         status, first_detected_at, last_detected_at
       )
       SELECT lockfile_id, advisory_id, package_name, version, fixed_version, 'open', now(), now()
       FROM jsonb_to_recordset($1::jsonb) AS row(
         lockfile_id uuid, advisory_id text, package_name text, version text, fixed_version text
       )
       ON CONFLICT (lockfile_id, advisory_id, package_name, version) DO UPDATE SET
         status = 'open', resolved_at = NULL,
         last_detected_at = excluded.last_detected_at, fixed_version = excluded.fixed_version`,
      [rows],
    );
    // Within a transaction now() is constant, so anything older was not detected this time.
    await manager.query(
      `UPDATE findings SET status = 'resolved', resolved_at = now()
       FROM lockfiles
       WHERE lockfiles.id = findings.lockfile_id AND lockfiles.repository_id = $1
         AND findings.status = 'open' AND findings.last_detected_at < now()`,
      [repositoryId],
    );
  }
}

function keyOf({ packageName, version }: PackageVersion): string {
  return `${packageName}@${version}`;
}

function uniquePackages(present: PresentPackage[]): PackageVersion[] {
  return [...new Map(present.map((target) => [keyOf(target), target])).values()];
}
