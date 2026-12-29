import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryAudit } from '../../../entities/inventory/inventory-audit.entity';
import { warehouseFolioScope, nextFolio } from '../../billing/utils/company-folio.util';

@Injectable()
export class InventoryAuditFolioService {
  constructor(
    @InjectRepository(InventoryAudit)
    private readonly auditRepo: Repository<InventoryAudit>,
  ) {}

  /** AUD-000001 por organización; AUD-VTI-000001 si los folios van por razón social (la del almacén). */
  async generateFolio(tenantId: string, warehouseId?: string | null): Promise<string> {
    const db = this.auditRepo.manager;
    return nextFolio(db, 'inv_s_inventory_audits', tenantId, 'AUD', await warehouseFolioScope(db, tenantId, warehouseId));
  }
}
