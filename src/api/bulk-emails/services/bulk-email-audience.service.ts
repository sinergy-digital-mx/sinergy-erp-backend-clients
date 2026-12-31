import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { CampaignAudience } from '../../../entities/bulk-emails/email-campaign.entity';
import { AudienceCandidate, buildAudience } from '../utils/audience.util';

type Scope = Pick<CampaignAudience, 'customers' | 'leads'>['customers'];

/** De la selección del usuario a la lista final de correos. */
@Injectable()
export class BulkEmailAudienceService {
  constructor(private readonly db: DataSource) {}

  /** Grupos de clientes y prospectos con cuántos tienen correo. */
  async options(tenantId: string) {
    const [customers, leads] = await Promise.all([this.groups(tenantId, 'customers', 'customer_groups'), this.groups(tenantId, 'leads', 'lead_groups')]);
    return { customers, leads };
  }

  async resolve(tenantId: string, audience: CampaignAudience) {
    const [customers, leads, suppressed] = await Promise.all([
      this.people(tenantId, 'customer', audience.customers, audience.customer_groups),
      this.people(tenantId, 'lead', audience.leads, audience.lead_groups),
      this.db.query('SELECT email FROM email_suppressions WHERE tenant_id = ?', [tenantId]) as Promise<Array<{ email: string }>>,
    ]);
    const extra: AudienceCandidate[] = audience.extra.map((item) => ({ source: 'extra', source_id: null, email: item.email, name: item.name ?? '' }));
    // Clientes primero: si alguien también es prospecto, se usan los datos del cliente.
    return buildAudience([...customers, ...extra, ...leads], new Set(suppressed.map((row) => row.email.toLowerCase())));
  }

  private async people(tenantId: string, source: 'customer' | 'lead', scope: Scope, groups: string[]): Promise<AudienceCandidate[]> {
    if (scope === 'none' || (scope === 'groups' && !groups.length)) return [];
    const byGroup = scope === 'groups' ? 'AND p.group_id IN (?)' : '';
    const [table, origin] = source === 'customer' ? ['customers', 'NULL'] : ['leads', 'p.source'];
    const rows: Array<{ id: number; email: string | null; name: string; lastname: string | null; company: string | null; origin: string | null }> =
      await this.db.query(
        `SELECT p.id, p.email, p.name, p.lastname, p.company_name AS company, ${origin} AS origin
         FROM ${table} p WHERE p.tenant_id = ? ${byGroup} ORDER BY p.id`,
        scope === 'groups' ? [tenantId, groups] : [tenantId],
      );
    return rows.map(({ id, ...row }) => ({ source, source_id: String(id), ...row }));
  }

  private async groups(tenantId: string, table: 'customers' | 'leads', groupTable: 'customer_groups' | 'lead_groups') {
    const [groups, [all]] = await Promise.all([
      this.db.query(
        `SELECT g.id, g.name, COUNT(p.id) AS total, COALESCE(SUM(p.email LIKE '%@%'), 0) AS with_email
         FROM ${groupTable} g LEFT JOIN ${table} p ON p.group_id = g.id AND p.tenant_id = g.tenant_id
         WHERE g.tenant_id = ? GROUP BY g.id, g.name ORDER BY g.name`,
        [tenantId],
      ) as Promise<Array<Record<string, string>>>,
      this.db.query(`SELECT COUNT(*) AS total, COALESCE(SUM(email LIKE '%@%'), 0) AS with_email FROM ${table} WHERE tenant_id = ?`, [tenantId]),
    ]);
    return {
      total: Number(all.total),
      with_email: Number(all.with_email),
      groups: groups.map((group) => ({ id: group.id, name: group.name, total: Number(group.total), with_email: Number(group.with_email) })),
    };
  }
}
