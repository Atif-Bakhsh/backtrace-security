import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchema1798000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE repository_source AS ENUM ('github', 'demo');
      CREATE TYPE repository_status AS ENUM ('queued', 'indexing', 'ready', 'failed');
      CREATE TYPE advisory_severity AS ENUM ('unknown', 'low', 'moderate', 'high', 'critical');
      CREATE TYPE finding_status AS ENUM ('open', 'resolved');

      CREATE TABLE repositories (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        source repository_source NOT NULL,
        owner text NOT NULL,
        name text NOT NULL,
        default_branch text,
        status repository_status NOT NULL DEFAULT 'queued',
        failure_code text,
        head_sha text,
        lockfile_count int NOT NULL DEFAULT 0,
        snapshot_count int NOT NULL DEFAULT 0,
        skipped_snapshot_count int NOT NULL DEFAULT 0,
        history_truncated boolean NOT NULL DEFAULT false,
        latest_snapshot_unreadable boolean NOT NULL DEFAULT false,
        indexed_at timestamptz,
        checked_at timestamptz,
        last_scanned_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      -- GitHub treats owner and repository names as case-insensitive.
      CREATE UNIQUE INDEX repositories_source_name_key
        ON repositories (source, lower(owner), lower(name));

      CREATE TABLE lockfiles (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        repository_id uuid NOT NULL REFERENCES repositories ON DELETE CASCADE,
        path text NOT NULL,
        UNIQUE (repository_id, path)
      );

      CREATE TABLE commits (
        id uuid PRIMARY KEY,
        repository_id uuid NOT NULL REFERENCES repositories ON DELETE CASCADE,
        sha text NOT NULL,
        position int NOT NULL,
        committed_at timestamptz NOT NULL,
        author_name text NOT NULL,
        subject text NOT NULL,
        pull_request_number int,
        UNIQUE (repository_id, position)
      );

      CREATE TABLE package_exposures (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        lockfile_id uuid NOT NULL REFERENCES lockfiles ON DELETE CASCADE,
        package_name text NOT NULL,
        version text NOT NULL,
        is_direct boolean,
        is_dev_only boolean NOT NULL,
        dependency_path text[],
        introduced_commit_id uuid NOT NULL REFERENCES commits ON DELETE CASCADE,
        introduced_on_or_before boolean NOT NULL,
        removed_commit_id uuid REFERENCES commits ON DELETE CASCADE,
        removed_on_or_before boolean NOT NULL
      );
      -- Incident search.
      CREATE INDEX package_exposures_package_idx ON package_exposures (package_name, version);
      -- The daily scan only reads what is installed now.
      CREATE INDEX package_exposures_present_idx ON package_exposures (lockfile_id)
        WHERE removed_commit_id IS NULL;
      -- Dependency changes per commit.
      CREATE INDEX package_exposures_introduced_idx ON package_exposures (introduced_commit_id);
      CREATE INDEX package_exposures_removed_idx ON package_exposures (removed_commit_id);

      CREATE TABLE advisories (
        id text PRIMARY KEY,
        aliases text[] NOT NULL,
        summary text NOT NULL,
        severity advisory_severity NOT NULL,
        is_malware boolean NOT NULL,
        affected jsonb NOT NULL,
        published_at timestamptz,
        osv_modified text NOT NULL
      );

      CREATE TABLE findings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        lockfile_id uuid NOT NULL REFERENCES lockfiles ON DELETE CASCADE,
        advisory_id text NOT NULL REFERENCES advisories,
        package_name text NOT NULL,
        version text NOT NULL,
        fixed_version text,
        status finding_status NOT NULL,
        first_detected_at timestamptz NOT NULL,
        last_detected_at timestamptz NOT NULL,
        resolved_at timestamptz,
        UNIQUE (lockfile_id, advisory_id, package_name, version),
        CHECK ((status = 'resolved') = (resolved_at IS NOT NULL))
      );
      CREATE INDEX findings_status_idx ON findings (status);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE findings, advisories, package_exposures, commits, lockfiles, repositories;
      DROP TYPE finding_status, advisory_severity, repository_status, repository_source;
    `);
  }
}
