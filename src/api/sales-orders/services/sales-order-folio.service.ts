import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { companyFolioScope, nextFolio } from '../../billing/utils/company-folio.util';

@Injectable()
export class SalesOrderFolioService {
  constructor(
    @InjectRepository(SalesOrder)
    private readonly salesOrderRepo: Repository<SalesOrder>,
  ) {}

  /** OSV-000001 por organización; OSV-VTI-000001 si los folios van por razón social. */
  async generateFolio(tenantId: string, companyId?: string | null): Promise<string> {
    const db = this.salesOrderRepo.manager;
    return nextFolio(db, 'inv_s_sales_orders', tenantId, 'OSV', await companyFolioScope(db, tenantId, companyId));
  }
}
