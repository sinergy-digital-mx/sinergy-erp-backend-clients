import { MigrationInterface, QueryRunner } from 'typeorm';

/** Hora de entrada en vigor de una versión y programación para que se publique sola. No cambia datos. */
const COLUMNS: Array<[string, string]> = [
  // Hora local (HH:mm) que acompaña a valid_from.
  ['valid_from_time', 'char(5) NULL AFTER valid_from'],
  // Momento exacto en UTC. Con valor = borrador programado.
  ['scheduled_at', 'datetime NULL AFTER valid_to'],
  ['scheduled_by', 'varchar(36) NULL AFTER scheduled_at'],
];
const INDEX = 'price_list_version_schedule_index';

export class SchedulePriceListVersions1799630000000 implements MigrationInterface {
  name = 'SchedulePriceListVersions1799630000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [name, definition] of COLUMNS) {
      if (!(await queryRunner.hasColumn('price_list_versions', name))) {
        await queryRunner.query(`ALTER TABLE price_list_versions ADD COLUMN ${name} ${definition}`);
      }
    }
    if (!(await this.hasIndex(queryRunner))) {
      await queryRunner.query(`ALTER TABLE price_list_versions ADD KEY ${INDEX} (status, scheduled_at)`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (await this.hasIndex(queryRunner)) await queryRunner.query(`ALTER TABLE price_list_versions DROP KEY ${INDEX}`);
    for (const [name] of [...COLUMNS].reverse()) {
      if (await queryRunner.hasColumn('price_list_versions', name)) {
        await queryRunner.query(`ALTER TABLE price_list_versions DROP COLUMN ${name}`);
      }
    }
  }

  private async hasIndex(queryRunner: QueryRunner): Promise<boolean> {
    return (await queryRunner.query(`SHOW INDEX FROM price_list_versions WHERE Key_name = '${INDEX}'`)).length > 0;
  }
}
