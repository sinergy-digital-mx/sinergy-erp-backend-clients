import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Mesa de Control: pesaje real y verificación de tarima.
 * - Tarea de almacén: nota y conteo cuando el verificador la regresa (returned_*, return_count).
 * - Línea: problema que marcó el verificador (verify_issue: missing / excess / qty).
 */
export class ControlDeskWeighVerify1799010000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const add = async (table: string, column: string, ddl: string) => {
      const rows: Array<{ n: number }> = await queryRunner.query(
        `SELECT COUNT(*) AS n FROM information_schema.columns
          WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
        [table, column],
      );
      if (Number(rows[0]?.n ?? 0) === 0) {
        await queryRunner.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
      }
    };
    await add('control_desk_pick_tasks', 'return_note', 'varchar(500) NULL');
    await add('control_desk_pick_tasks', 'returned_at', 'timestamp NULL');
    await add('control_desk_pick_tasks', 'returned_by', 'varchar(36) NULL');
    await add('control_desk_pick_tasks', 'return_count', 'int NOT NULL DEFAULT 0');
    await add('control_desk_pick_lines', 'verify_issue', 'varchar(16) NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE control_desk_pick_lines DROP COLUMN verify_issue');
    await queryRunner.query(
      'ALTER TABLE control_desk_pick_tasks DROP COLUMN return_note, DROP COLUMN returned_at, DROP COLUMN returned_by, DROP COLUMN return_count',
    );
  }
}
