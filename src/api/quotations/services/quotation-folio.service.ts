import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Quotation } from '../../../entities/quotations/quotation.entity';
import { companyFolioScope, nextFolio } from '../../billing/utils/company-folio.util';

@Injectable()
export class QuotationFolioService {
  constructor(
    @InjectRepository(Quotation)
    private readonly quotationRepo: Repository<Quotation>,
  ) {}

  /** COT-000001 por organización; COT-VTI-000001 si los folios van por razón social. */
  async generateFolio(tenantId: string, companyId?: string | null): Promise<string> {
    const db = this.quotationRepo.manager;
    return nextFolio(db, 'inv_s_quotations', tenantId, 'COT', await companyFolioScope(db, tenantId, companyId));
  }
}
