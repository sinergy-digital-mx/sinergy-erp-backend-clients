import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { folioCompanies, foliosPerCompany } from './utils/company-folio.util';

@Injectable()
export class FolioSettingsService {
  constructor(private readonly dataSource: DataSource) {}

  async get(tenantId: string) {
    const [per_company, companies] = await Promise.all([
      foliosPerCompany(this.dataSource, tenantId),
      folioCompanies(this.dataSource, tenantId),
    ]);
    return {
      per_company,
      companies: companies.map(({ id, razon_social, code }) => ({ id, name: razon_social, code, example: `OSV-${code}-000001` })),
    };
  }

  /** Los folios ya dados no cambian; aplica a los siguientes. */
  async update(tenantId: string, userId: string, perCompany: boolean) {
    await this.dataSource.query(
      `INSERT INTO folio_settings (tenant_id, per_company, updated_by) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE per_company = VALUES(per_company), updated_by = VALUES(updated_by)`,
      [tenantId, perCompany ? 1 : 0, userId],
    );
    return this.get(tenantId);
  }
}
