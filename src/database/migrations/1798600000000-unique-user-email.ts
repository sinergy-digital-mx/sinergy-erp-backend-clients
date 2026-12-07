import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * El correo de usuario es único en todo el sistema (se inicia sesión con él).
 * - Correos vacíos pasan a NULL y todos se guardan sin espacios y en minúsculas.
 * - Divino: tres empleados compartían el correo de Tanya Castro; se quedan sin correo
 *   (decisión del 2026-12-07) hasta que se les capture uno propio.
 */
const SHARED_EMAIL_EMPLOYEE_IDS = [
  '2882883a-1730-4bca-a416-6f74702d90bf', // Omar Garcia Ballesteros
  'df54efdf-1983-4043-8df5-6057ba88916e', // Ricardo Alvarez
  'ee45243c-12a1-4b44-90f9-b289b46d9beb', // David Alvarez
];

export class UniqueUserEmail1798600000000 implements MigrationInterface {
  name = 'UniqueUserEmail1798600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE users SET email = NULL WHERE TRIM(COALESCE(email, '')) = ''`);
    await queryRunner.query(`UPDATE users SET email = LOWER(TRIM(email)) WHERE email IS NOT NULL`);
    await queryRunner.query(
      `UPDATE users SET email = NULL WHERE id IN (${SHARED_EMAIL_EMPLOYEE_IDS.map(() => '?').join(',')})`,
      SHARED_EMAIL_EMPLOYEE_IDS,
    );

    const existing: { n: number | string }[] = await queryRunner.query(
      `SELECT COUNT(*) AS n FROM information_schema.statistics
        WHERE table_schema = DATABASE() AND table_name = 'users' AND index_name = 'uq_users_email'`,
    );
    if (Number(existing[0]?.n ?? 0) === 0) {
      await queryRunner.query(`CREATE UNIQUE INDEX uq_users_email ON users (email)`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX uq_users_email ON users`);
  }
}
