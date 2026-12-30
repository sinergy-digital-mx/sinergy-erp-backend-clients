import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PosCancellationRequest } from '../../entities/pos/pos-cancellation-request.entity';
import { PosSettingsService } from '../pos-configuration/services/pos-settings.service';
import { JwtPermissionUser, userHasJwtPermission } from '../rbac/utils/jwt-permission.util';

export interface CancellationUser extends JwtPermissionUser {
  id: string;
  tenant_id: string;
}

export interface CancellationTarget {
  sales_order_id?: string | null;
  quotation_id?: string | null;
}

interface TargetSnapshot {
  folio: string | null;
  amount: number;
  billing_branch_id: string | null;
  general_status: string;
}

const NAME_SQL = (alias: string) => `NULLIF(TRIM(CONCAT_WS(' ', ${alias}.first_name, ${alias}.last_name)), '')`;

/**
 * Cancelaciones con autorización. La regla es por organización (Configuración › Punto de venta) y viene
 * apagada: sin ella nada cambia. Encendida, solo cancela quien tiene `sales_orders:delete`; los demás la piden.
 */
@Injectable()
export class PosCancellationsService {
  constructor(
    @InjectRepository(PosCancellationRequest)
    private readonly repo: Repository<PosCancellationRequest>,
    private readonly settings: PosSettingsService,
    private readonly dataSource: DataSource,
  ) {}

  canAuthorize(user: CancellationUser): boolean {
    return userHasJwtPermission(user, 'sales_orders', 'delete');
  }

  async assertCanCancel(user: CancellationUser): Promise<void> {
    if (this.canAuthorize(user) || !(await this.isRequired(user.tenant_id))) return;
    throw new ForbiddenException('Solo un gerente puede cancelar. Solicita la cancelación y se revisa en Caja.');
  }

  /** Lo que la pantalla necesita para poner «Cancelar» o «Solicitar cancelación». */
  async policy(user: CancellationUser, target: CancellationTarget) {
    const required = await this.isRequired(user.tenant_id);
    const canCancel = !required || this.canAuthorize(user);
    const hasTarget = !!(target.sales_order_id || target.quotation_id);
    const [pending] = required && hasTarget ? await this.list(user.tenant_id, { target }) : [];
    return { approval_required: required, can_cancel: canCancel, pending: pending ?? null };
  }

  async request(user: CancellationUser, target: CancellationTarget, reason?: string) {
    if (!(await this.isRequired(user.tenant_id))) {
      throw new BadRequestException('Las cancelaciones no necesitan autorización en esta empresa');
    }
    const key = this.targetKey(target);
    const snapshot = await this.snapshot(user.tenant_id, target);
    if (snapshot.general_status === 'Cancelada') throw new BadRequestException('Ya está cancelada');
    const existing = await this.repo.findOne({ where: { tenant_id: user.tenant_id, status: 'pending', ...key } });
    if (!existing) {
      await this.repo.save(
        this.repo.create({
          ...key,
          tenant_id: user.tenant_id,
          folio: snapshot.folio,
          amount: snapshot.amount,
          billing_branch_id: snapshot.billing_branch_id,
          reason: reason?.trim() || null,
          status: 'pending',
          requested_by: user.id,
        }),
      );
    }
    const [row] = await this.list(user.tenant_id, { target });
    return row;
  }

  async findPending(tenantId: string, id: string): Promise<PosCancellationRequest> {
    const row = await this.repo.findOne({ where: { id, tenant_id: tenantId } });
    if (!row) throw new NotFoundException('Solicitud de cancelación no encontrada');
    if (row.status !== 'pending') throw new BadRequestException('Esa solicitud ya se atendió');
    return row;
  }

  async reject(user: CancellationUser, id: string, note?: string) {
    await this.assertCanCancel(user);
    const row = await this.findPending(user.tenant_id, id);
    await this.repo.update(
      { id: row.id, status: 'pending' },
      { status: 'rejected', resolved_by: user.id, resolved_at: new Date(), resolution_note: note?.trim() || null },
    );
    return { id: row.id, folio: row.folio, status: 'rejected' as const };
  }

  /**
   * Ya se canceló: cierra la solicitud pendiente (o deja el registro si el gerente canceló directo)
   * y la liga al corte abierto de la sucursal para que salga en sus movimientos.
   */
  async recordCancelled(user: CancellationUser, target: CancellationTarget): Promise<void> {
    if (!(await this.isRequired(user.tenant_id))) return;
    const key = this.targetKey(target);
    const snapshot = await this.snapshot(user.tenant_id, target);
    const pending = await this.repo.findOne({ where: { tenant_id: user.tenant_id, status: 'pending', ...key } });
    await this.repo.save({
      ...(pending ?? this.repo.create({ ...key, tenant_id: user.tenant_id, requested_by: user.id })),
      folio: snapshot.folio,
      amount: snapshot.amount,
      billing_branch_id: snapshot.billing_branch_id,
      status: 'approved' as const,
      resolved_by: user.id,
      resolved_at: new Date(),
      pos_daily_shift_id: await this.openShiftId(user.tenant_id, snapshot.billing_branch_id),
    });
  }

  /** Solicitudes pendientes de una sucursal o de una venta / anticipo. */
  async list(tenantId: string, filter: { branchId?: string; target?: CancellationTarget }) {
    const where = [`r.tenant_id = ?`, `r.status = 'pending'`];
    const params: unknown[] = [tenantId];
    if (filter.branchId) {
      where.push('r.billing_branch_id = ?');
      params.push(filter.branchId);
    }
    if (filter.target) {
      const [[column, value]] = Object.entries(this.targetKey(filter.target));
      where.push(`r.${column} = ?`);
      params.push(value);
    }
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT r.id, r.sales_order_id, r.quotation_id, r.folio, r.amount, r.reason, r.created_at,
              ${NAME_SQL('u')} AS requested_by_name,
              COALESCE(NULLIF(so.walk_in_name, ''), NULLIF(q.walk_in_name, ''), NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''), c.company_name) AS customer_name,
              EXISTS (SELECT 1 FROM pos_sale_collections pc WHERE pc.sales_order_id = r.sales_order_id) AS collected
         FROM pos_cancellation_requests r
         LEFT JOIN users u ON u.id = r.requested_by
         LEFT JOIN inv_s_sales_orders so ON so.id = r.sales_order_id
         LEFT JOIN inv_s_quotations q ON q.id = r.quotation_id
         LEFT JOIN customers c ON c.id = COALESCE(so.customer_id, q.customer_id)
        WHERE ${where.join(' AND ')}
        ORDER BY r.created_at ASC`,
      params,
    );
    return rows.map((row) => ({
      ...row,
      kind: row.sales_order_id ? ('sale' as const) : ('advance' as const),
      amount: Number(row.amount),
      /** Ya se cobró: al cancelarla hay que regresar el dinero. */
      collected: !!Number(row.collected),
    }));
  }

  private async isRequired(tenantId: string): Promise<boolean> {
    return (await this.settings.get(tenantId)).cancel_needs_approval;
  }

  private targetKey(target: CancellationTarget): { sales_order_id: string } | { quotation_id: string } {
    if (target.sales_order_id) return { sales_order_id: target.sales_order_id };
    if (target.quotation_id) return { quotation_id: target.quotation_id };
    throw new BadRequestException('Falta indicar la venta o el anticipo');
  }

  private async snapshot(tenantId: string, target: CancellationTarget): Promise<TargetSnapshot> {
    const table = target.sales_order_id ? 'inv_s_sales_orders' : 'inv_s_quotations';
    const [row] = await this.dataSource.query(
      `SELECT d.folio, d.total, d.general_status, COALESCE(d.billing_branch_id, w.billing_branch_id) AS billing_branch_id
         FROM ${table} d LEFT JOIN warehouses w ON w.id = d.warehouse_id
        WHERE d.id = ? AND d.tenant_id = ?`,
      [target.sales_order_id || target.quotation_id, tenantId],
    );
    if (!row) throw new NotFoundException('No se encontró la venta');
    return { ...row, amount: Number(row.total ?? 0) };
  }

  private async openShiftId(tenantId: string, branchId: string | null): Promise<string | null> {
    if (!branchId) return null;
    const [row] = await this.dataSource.query(
      `SELECT id FROM pos_daily_shifts WHERE tenant_id = ? AND billing_branch_id = ? AND status = 'open'
        ORDER BY created_at DESC LIMIT 1`,
      [tenantId, branchId],
    );
    return row?.id ?? null;
  }
}
