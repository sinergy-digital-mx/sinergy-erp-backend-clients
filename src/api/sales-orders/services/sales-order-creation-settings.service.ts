import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { SalesOrderCreationSettings } from '../../../entities/sales-orders/sales-order-creation-settings.entity';
import { LogisticsRoutesService } from '../../logistics-routes/logistics-routes.service';
import {
  normalizeSalesOrderCreationFields,
  SalesOrderCreationFields,
} from '../utils/sales-order-creation-settings.util';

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
    manual_caja: { id: string; razon_social: string; manual_orders_to_caja: boolean }[];
  }> {
    const fields = await this.readFields(tenantId);
    const routesEnabled = await this.logisticsRoutes.isEnabled(tenantId);
    const routes = routesEnabled
      ? (await this.logisticsRoutes.list(tenantId, true)).map((route) => ({
          id: route.id,
          name: route.name,
          code: route.code,
        }))
      : [];
    const manualCaja = await this.getManualCaja(tenantId);
    return { fields, routes_enabled: routesEnabled, routes, manual_caja: manualCaja };
  }

  /** Razones sociales de la organización con su interruptor «órdenes manuales a caja». */
  async getManualCaja(tenantId: string): Promise<
    { id: string; razon_social: string; manual_orders_to_caja: boolean }[]
  > {
    const rows: { id: string; razon_social: string; flag: number | string }[] = await this.repo.manager.query(
      `SELECT id, razon_social, manual_orders_to_caja AS flag FROM fiscal_configurations
        WHERE tenant_id = ? ORDER BY is_default DESC, razon_social`,
      [tenantId],
    );
    return rows.map((row) => ({
      id: row.id,
      razon_social: row.razon_social,
      manual_orders_to_caja: Number(row.flag) === 1,
    }));
  }

  async updateManualCaja(
    tenantId: string,
    items: { fiscal_configuration_id: string; manual_orders_to_caja: boolean }[],
  ) {
    for (const item of items) {
      // Solo razones sociales de esta organización.
      await this.repo.manager.query(
        `UPDATE fiscal_configurations SET manual_orders_to_caja = ? WHERE id = ? AND tenant_id = ?`,
        [item.manual_orders_to_caja ? 1 : 0, item.fiscal_configuration_id, tenantId],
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
        existing.fields = fields;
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

  private async readFields(tenantId: string): Promise<SalesOrderCreationFields> {
    try {
      const row = await this.repo.findOne({ where: { tenant_id: tenantId } });
      return normalizeSalesOrderCreationFields(row?.fields);
    } catch (error) {
      if (this.isMissingTable(error)) return normalizeSalesOrderCreationFields(undefined);
      throw error;
    }
  }

  private isMissingTable(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) return false;
    const driver = error.driverError as { code?: string; message?: string } | undefined;
    return driver?.code === 'ER_NO_SUCH_TABLE' || String(driver?.message || error.message).includes("doesn't exist");
  }
}
