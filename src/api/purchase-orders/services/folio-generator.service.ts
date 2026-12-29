import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PurchaseOrderBatch } from '../../../entities/purchase-orders/purchase-order-batch.entity';
import { companyFolioScope, nextFolio } from '../../billing/utils/company-folio.util';

@Injectable()
export class FolioGeneratorService {
  constructor(
    @InjectRepository(PurchaseOrderBatch)
    private readonly purchaseOrderBatchRepository: Repository<PurchaseOrderBatch>,
  ) {}

  /** ODC-000001 por organización; ODC-VTI-000001 si los folios van por razón social. */
  async generateFolio(tenantId: string, companyId?: string | null): Promise<string> {
    const db = this.purchaseOrderBatchRepository.manager;
    return nextFolio(db, 'inv_s_purchase_order_batch', tenantId, 'ODC', await companyFolioScope(db, tenantId, companyId));
  }
}
