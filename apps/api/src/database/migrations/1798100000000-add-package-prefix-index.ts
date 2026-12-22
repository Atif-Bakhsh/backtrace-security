import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Search suggestions match the start of a name, which the default index cannot do. */
export class AddPackagePrefixIndex1798100000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX package_exposures_package_prefix_idx
         ON package_exposures (package_name text_pattern_ops)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX package_exposures_package_prefix_idx');
  }
}
