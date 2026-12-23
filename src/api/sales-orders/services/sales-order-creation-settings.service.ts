import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { SalesOrderCreationSettings } from '../../../entities/sales-orders/sales-order-creation-settings.entity';
import { LogisticsRoutesService } from '../../logistics-routes/logistics-routes.service';
import {
  normalizeSalesOrderCreationFields,
  SalesOrderCreationFields,
} from '../utils/sales-order-creation-settings.util';
import { normalizeSalesOrderRules, readSalesOrderRules, SalesOrderRules } from '../utils/sales-order-rules.util';

/** Por razón social: caja de órdenes manuales y valores iniciales del alta de orden. */
export interface FiscalOrderDefaults {
  id: string;
  razon_social: string;
  manual_orders_to_caja: boolean;
  default_selection_assembly: boolean | null;
  default_for_shipping: boolean | null;
}

const MISSING_TABLE_MESSAGE =
  'Falta aplicar la actualización de base de datos de la configuración de órdenes de venta.';

@Injectable()
export class SalesOrderCreationSettingsService {
  constructor(
    @InjectRepository(SalesOrderCreationSettings)
    private readonly repo: Repository<SalesOrderCreationSettings>,
    private readonly logisticsRoutes: LogisticsRoutesService,
  ) {}

  async get(tenantId: string): Promise<{
    fields: SalesOrderCreationFields;
    routes_enabled: boolean;
    routes: { id: string; name: string; code: string }[];
    manual_caja: FiscalOrderDefaults[];
    allow_out_of_stock: boolean;
    rules: SalesOrderRules;
  }> {
    const { fields, rules } = await this.readSettings(tenantId);
    const routesEnabled = await this.logisticsRoutes.isEnabled(tenantId);
    const routes = routesEnabled
      ? (await this.logisticsRoutes.list(tenantId, true)).map((route) => ({
          id: route.id,
          name: route.name,
          code: route.code,
        }))
      : [];
    const manualCaja = await this.getManualCaja(tenantId);
    const allowOutOfStock = await this.isOutOfStockAllowed(tenantId);
    return { fields, routes_enabled: routesEnabled, routes, manual_caja: manualCaja, allow_out_of_stock: allowOutOfStock, rules };
  }

  /** ¿La organización puede crear órdenes sin stock? (quedan «Creada» y esperan inventario). */
  async isOutOfStockAllowed(tenantId: string): Promise<boolean> {
    try {
      const rows: { flag: number | string | null }[] = await this.repo.manager.query(
        `SELECT allow_out_of_stock AS flag FROM sales_order_creation_settings WHERE tenant_id = ? LIMIT 1`,
        [tenantId],
      );
      return Number(rows[0]?.flag ?? 0) === 1;
    } catch {
      return false;
    }
  }

  async updateStockPolicy(tenantId: string, userId: string, allow: boolean): Promise<{ allow_out_of_stock: boolean }> {
    try {
      const existing = await this.repo.findOne({ where: { tenant_id: tenantId } });
      if (existing) {
        existing.allow_out_of_stock = allow;
        existing.updated_by = userId;
        await this.repo.save(existing);
      } else {
        await this.repo.save(
          this.repo.create({
            tenant_id: tenantId,
            fields: normalizeSalesOrderCreationFields(undefined),
            allow_out_of_stock: allow,
            updated_by: userId,
          }),
        );
      }
      return { allow_out_of_stock: allow };
    } catch (error) {
      if (this.isMissingTable(error)) {
        throw new BadRequestException(MISSING_TABLE_MESSAGE);
      }
      throw error;
    }
  }

  /** Razones sociales de la organización con su interruptor «órdenes manuales a caja». */
  async getManualCaja(tenantId: string): Promise<
    FiscalOrderDefaults[]
  > {
    const rows: {
      id: string;
      razon_social: string;
      flag: number | string;
      assembly: number | string | null;
      shipping: number | string | null;
    }[] = await this.repo.manager.query(
      `SELECT id, razon_social, manual_orders_to_caja AS flag,
              so_default_selection_assembly AS assembly, so_default_for_shipping AS shipping
         FROM fiscal_configurations
        WHERE tenant_id = ? ORDER BY is_default DESC, razon_social`,
      [tenantId],
    );
    const tri = (value: number | string | null) => (value === null || value === undefined ? null : Number(value) === 1);
    return rows.map((row) => ({
      id: row.id,
      razon_social: row.razon_social,
      manual_orders_to_caja: Number(row.flag) === 1,
      default_selection_assembly: tri(row.assembly),
      default_for_shipping: tri(row.shipping),
    }));
  }

  async updateManualCaja(
    tenantId: string,
    items: {
      fiscal_configuration_id: string;
      manual_orders_to_caja: boolean;
      default_selection_assembly?: boolean | null;
      default_for_shipping?: boolean | null;
    }[],
  ) {
    const tri = (value: boolean | null | undefined) => (value === null ? null : value ? 1 : 0);
    for (const item of items) {
      const sets = ['manual_orders_to_caja = ?'];
      const params: unknown[] = [item.manual_orders_to_caja ? 1 : 0];
      if (item.default_selection_assembly !== undefined) {
        sets.push('so_default_selection_assembly = ?');
        params.push(tri(item.default_selection_assembly));
      }
      if (item.default_for_shipping !== undefined) {
        sets.push('so_default_for_shipping = ?');
        params.push(tri(item.default_for_shipping));
      }
      // Solo razones sociales de esta organización.
      await this.repo.manager.query(
        `UPDATE fiscal_configurations SET ${sets.join(', ')} WHERE id = ? AND tenant_id = ?`,
        [...params, item.fiscal_configuration_id, tenantId],
      );
    }
    return this.getManualCaja(tenantId);
  }

  async update(
    tenantId: string,
    userId: string,
    rawFields: unknown,
  ): Promise<{ fields: SalesOrderCreationFields }> {
    const fields = normalizeSalesOrderCreationFields(rawFields);
    try {
      const existing = await this.repo.findOne({ where: { tenant_id: tenantId } });
      if (existing) {
        // Las reglas viven en el mismo JSON: guardar los campos no las borra.
        existing.fields = { ...fields, rules: readSalesOrderRules(existing.fields) };
        existing.updated_by = userId;
        await this.repo.save(existing);
      } else {
        await this.repo.save(
          this.repo.create({
            tenant_id: tenantId,
            fields,
            updated_by: userId,
          }),
        );
      }
      return { fields };
    } catch (error) {
      if (this.isMissingTable(error)) {
        throw new BadRequestException(MISSING_TABLE_MESSAGE);
      }
      throw error;
    }
  }

  /** Reglas de la organización (sin configuración = todo como siempre). */
  async getRules(tenantId: string): Promise<SalesOrderRules> {
    return (await this.readSettings(tenantId)).rules;
  }

  /** Cambia solo las reglas indicadas; las demás se quedan igual. */
  async updateRules(tenantId: string, userId: string, patch: unknown): Promise<{ rules: SalesOrderRules }> {
    try {
      const existing = await this.repo.findOne({ where: { tenant_id: tenantId } });
      const incoming = patch && typeof patch === 'object' ? (patch as Record<string, unknown>) : {};
      const rules = normalizeSalesOrderRules({ ...readSalesOrderRules(existing?.fields), ...incoming });
      if (existing) {
        existing.fields = { ...existing.fields, rules };
        existing.updated_by = userId;
        await this.repo.save(existing);
      } else {
        await this.repo.save(
          this.repo.create({
            tenant_id: tenantId,
            fields: { ...normalizeSalesOrderCreationFields(undefined), rules },
            updated_by: userId,
          }),
        );
      }
      return { rules };
    } catch (error) {
      if (this.isMissingTable(error)) throw new BadRequestException(MISSING_TABLE_MESSAGE);
      throw error;
    }
  }

  private async readSettings(
    tenantId: string,
  ): Promise<{ fields: SalesOrderCreationFields; rules: SalesOrderRules }> {
    try {
      const row = await this.repo.findOne({ where: { tenant_id: tenantId } });
      return { fields: normalizeSalesOrderCreationFields(row?.fields), rules: readSalesOrderRules(row?.fields) };
    } catch (error) {
      if (this.isMissingTable(error)) {
        return { fields: normalizeSalesOrderCreationFields(undefined), rules: readSalesOrderRules(undefined) };
      }
      throw error;
    }
  }

  private isMissingTable(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) return false;
    const driver = error.driverError as { code?: string; message?: string } | undefined;
    return driver?.code === 'ER_NO_SUCH_TABLE' || String(driver?.message || error.message).includes("doesn't exist");
  }
}
