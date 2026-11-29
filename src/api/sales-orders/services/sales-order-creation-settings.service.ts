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
    return { fields, routes_enabled: routesEnabled, routes };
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
