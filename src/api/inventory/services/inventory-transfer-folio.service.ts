import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryTransfer } from '../../../entities/inventory/inventory-transfer.entity';
import { warehouseFolioScope, nextFolio } from '../../billing/utils/company-folio.util';

@Injectable()
export class InventoryTransferFolioService {
  constructor(
    @InjectRepository(InventoryTransfer)
    private readonly transferRepo: Repository<InventoryTransfer>,
  ) {}

  /** TRF-000001 por organización; TRF-VTI-000001 si los folios van por razón social (la del almacén que envía). */
  async generateFolio(tenantId: string, warehouseId?: string | null): Promise<string> {
    const db = this.transferRepo.manager;
    return nextFolio(db, 'inv_s_inventory_transfers', tenantId, 'TRF', await warehouseFolioScope(db, tenantId, warehouseId));
  }
}
