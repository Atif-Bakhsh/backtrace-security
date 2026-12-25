import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Stored history missed changes behind `git pull` merges. The next refresh reads it again. */
export class RereadHistory1798200000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('UPDATE repositories SET head_sha = NULL');
  }

  async down(): Promise<void> {
    // Nothing to undo: the next refresh fills the column in.
  }
}
