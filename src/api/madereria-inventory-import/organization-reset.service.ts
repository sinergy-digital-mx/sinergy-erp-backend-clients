import { BadRequestException, ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { createGzip } from 'zlib';
import { DataSource } from 'typeorm';
import { S3Service } from '../../common/services/s3.service';
import { PermissionService } from '../rbac/services/permission.service';
import { hasActiveImportJob } from './import-job.store';
import { ENTITY_CODE, MADERERIA_ORGANIZATION_ID, RESET_CONFIRMATION } from './madereria-inventory-import.constants';
import { RESET_DETACH_SQL, ResetGroup, ResetStep, resetSteps, TEST_INVOICE_SQL } from './organization-reset.plan';

export type OrganizationResetState = {
  status: 'idle' | 'running' | 'completed' | 'failed';
  percent: number;
  message: string;
  deleted: Partial<Record<ResetGroup, number>> | null;
  kept_invoices: number;
  error: string | null;
  finished_at: string | null;
};

const IDLE: OrganizationResetState = {
  status: 'idle',
  percent: 0,
  message: '',
  deleted: null,
  kept_invoices: 0,
  error: null,
  finished_at: null,
};
const CHUNK = 1000;
/** Renglones por lectura al respaldar: las facturas traen su XML completo. */
const BACKUP_CHUNK = 500;
const REAL_INVOICE = `tenant_id = ? AND NOT ${TEST_INVOICE_SQL}`;

/**
 * Borra los movimientos de prueba antes de entrar a producción. No toca catálogo, precios, clientes,
 * proveedores, usuarios, almacenes ni configuración. Solo para la organización de este módulo.
 */
@Injectable()
export class OrganizationResetService {
  private readonly logger = new Logger(OrganizationResetService.name);
  private state: OrganizationResetState = { ...IDLE };

  constructor(
    private readonly dataSource: DataSource,
    private readonly s3: S3Service,
    private readonly permissions: PermissionService,
  ) {}

  isRunning(): boolean {
    return this.state.status === 'running';
  }

  getState(organizationId: string): OrganizationResetState {
    this.assertOrganization(organizationId);
    return this.state;
  }

  async preview(organizationId: string, userId: string) {
    this.assertOrganization(organizationId);
    const allowed = await this.permissions.hasPermission(userId, organizationId, ENTITY_CODE, 'Delete');
    if (!allowed) return { can_reset: false, counts: [], real_invoices: 0, locked_reason: null, state: IDLE };
    const counts = await Promise.all(
      resetSteps(true)
        .filter((step) => step.counted)
        .map(async (step) => ({ group: step.group, table: step.table, total: await this.count(step.table, step.where, organizationId) })),
    );
    const realInvoices = await this.count('electronic_invoices', REAL_INVOICE, organizationId);
    return {
      can_reset: true,
      counts,
      real_invoices: realInvoices,
      locked_reason: await this.lockedReason(organizationId),
      state: this.state,
    };
  }

  async start(params: { organizationId: string; userId: string; confirmation: string; includeQuotations: boolean }) {
    this.assertOrganization(params.organizationId);
    if (params.confirmation.trim().toUpperCase() !== RESET_CONFIRMATION) {
      throw new BadRequestException(`Escribe ${RESET_CONFIRMATION} para confirmar`);
    }
    const locked = await this.lockedReason(params.organizationId);
    if (locked) throw new BadRequestException(locked);
    // Sin esperas entre revisar y marcar: dos clics seguidos no corren dos borrados.
    if (this.isRunning()) throw new BadRequestException('Ya hay un borrado en curso');
    if (hasActiveImportJob(params.organizationId)) {
      throw new BadRequestException('Hay una importación en curso. Espera a que termine.');
    }
    this.state = { ...IDLE, status: 'running', message: 'Preparando…' };
    setImmediate(() => void this.run(params));
    return this.state;
  }

  async run(params: { organizationId: string; userId: string; includeQuotations: boolean }): Promise<void> {
    try {
      const steps = resetSteps(params.includeQuotations);
      const idsByStep = await this.collectIds(steps, params.organizationId);
      this.update(5, 'Guardando el respaldo…');
      const backupKey = await this.backup(steps, idsByStep, params);
      const deleted = await this.deleteAll(steps, idsByStep, params.organizationId);
      const keptInvoices = await this.count('electronic_invoices', REAL_INVOICE, params.organizationId);
      this.logger.warn(`Datos de prueba borrados por ${params.userId}. Respaldo: ${backupKey}. ${JSON.stringify(deleted)}`);
      this.state = {
        status: 'completed',
        percent: 100,
        message: 'Listo',
        deleted,
        kept_invoices: keptInvoices,
        error: null,
        finished_at: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error('No se pudieron borrar los datos de prueba', error instanceof Error ? error.stack : String(error));
      this.state = {
        ...IDLE,
        status: 'failed',
        message: 'No se borró nada',
        error: 'No se pudo completar el borrado, así que no se borró nada. Intenta de nuevo.',
        finished_at: new Date().toISOString(),
      };
    }
  }

  private async collectIds(steps: ResetStep[], organizationId: string): Promise<string[][]> {
    const all: string[][] = [];
    for (const step of steps) {
      const rows: Array<{ id: string }> = await this.dataSource.query(
        `SELECT id FROM ${step.table} WHERE ${step.where}`,
        this.params(step.where, organizationId),
      );
      all.push(rows.map((row) => row.id));
    }
    return all;
  }

  /** Un renglón JSON por registro, comprimido, en el almacenamiento privado. Si falla, no se borra nada. */
  private async backup(
    steps: ResetStep[],
    idsByStep: string[][],
    params: { organizationId: string; userId: string },
  ): Promise<string> {
    const gzip = createGzip();
    const parts: Buffer[] = [];
    gzip.on('data', (part: Buffer) => parts.push(part));
    const done = new Promise<void>((resolve, reject) => gzip.once('end', resolve).once('error', reject));
    const write = (value: unknown) => gzip.write(`${JSON.stringify(value)}\n`);
    write({ organization_id: params.organizationId, user_id: params.userId, created_at: new Date().toISOString() });
    for (const [index, step] of steps.entries()) {
      if (step.skipBackup) continue;
      for (const ids of chunks(idsByStep[index], BACKUP_CHUNK)) {
        const rows: unknown[] = await this.dataSource.query(`SELECT * FROM ${step.table} WHERE id IN (?)`, [ids]);
        for (const row of rows) write({ table: step.table, row });
      }
      this.update(5 + Math.round((index / steps.length) * 45), 'Guardando el respaldo…');
    }
    gzip.end();
    await done;
    return this.s3.uploadFile(
      params.organizationId,
      'respaldos',
      'datos-de-prueba',
      Buffer.concat(parts),
      'respaldo.gz',
      'application/gzip',
    );
  }

  /** Todo o nada. Se borra por id: lo que alguien capture mientras corre no se pierde sin respaldo. */
  private async deleteAll(steps: ResetStep[], idsByStep: string[][], organizationId: string) {
    const deleted: Partial<Record<ResetGroup, number>> = {};
    await this.dataSource.transaction('READ COMMITTED', async (manager) => {
      for (const sql of RESET_DETACH_SQL) await manager.query(sql, [organizationId]);
      for (const [index, step] of steps.entries()) {
        for (const ids of chunks(idsByStep[index], CHUNK)) {
          await manager.query(`DELETE FROM ${step.table} WHERE id IN (?)`, [ids]);
        }
        if (step.counted && step.table !== 'pos_daily_shifts') deleted[step.group] = idsByStep[index].length;
        this.update(50 + Math.round((index / steps.length) * 49), 'Borrando…');
      }
    });
    return deleted;
  }

  /** En cuanto haya una factura real vigente la organización ya opera: el borrado se cierra solo. */
  private async lockedReason(organizationId: string): Promise<string | null> {
    const active = await this.count('electronic_invoices', `${REAL_INVOICE} AND stamp_status <> 'cancelled'`, organizationId);
    return active > 0 ? 'Ya hay facturas reales vigentes, así que los datos ya no se pueden borrar desde aquí.' : null;
  }

  private async count(table: string, where: string, organizationId: string): Promise<number> {
    const [row] = await this.dataSource.query(
      `SELECT COUNT(*) AS total FROM ${table} WHERE ${where}`,
      this.params(where, organizationId),
    );
    return Number(row?.total ?? 0);
  }

  private params(where: string, organizationId: string): string[] {
    return Array.from({ length: where.split('?').length - 1 }, () => organizationId);
  }

  private update(percent: number, message: string): void {
    this.state = { ...this.state, percent, message };
  }

  private assertOrganization(organizationId: string): void {
    if (organizationId !== MADERERIA_ORGANIZATION_ID) {
      throw new ForbiddenException('Esta opción no está disponible para tu empresa');
    }
  }
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
