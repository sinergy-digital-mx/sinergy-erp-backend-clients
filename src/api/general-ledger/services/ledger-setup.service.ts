import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager } from 'typeorm';
import { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import { LedgerSettings } from '../../../entities/general-ledger/ledger-settings.entity';
import type { SaveAccountDto, SettingsDto } from '../dto/general-ledger.dto';
import {
  BASE_CHART,
  DEFAULT_RULES,
  LEDGER_CONCEPTS,
  LedgerConcept,
  LedgerRule,
  RULE_GROUPINGS,
} from '../general-ledger.constants';
import type { LedgerParty } from '../utils/ledger-postings.util';

/** Configuración contable y catálogo de cuentas de cada razón social. */
@Injectable()
export class LedgerSetupService {
  constructor(private readonly dataSource: DataSource) {}

  async assertFiscal(tenantId: string, fiscalId: string): Promise<FiscalConfiguration> {
    const fiscal = await this.dataSource.getRepository(FiscalConfiguration).findOne({
      where: { id: fiscalId, tenant_id: tenantId },
      select: ['id', 'razon_social', 'rfc'],
    });
    if (!fiscal) throw new NotFoundException('No se encontró la razón social');
    return fiscal;
  }

  /** Razones sociales activas; así quien lleva la contabilidad no necesita permiso de Inventario. */
  listFiscals(tenantId: string): Promise<FiscalConfiguration[]> {
    return this.dataSource.getRepository(FiscalConfiguration).find({
      where: { tenant_id: tenantId, status: 'active' },
      select: ['id', 'razon_social', 'rfc', 'fiscal_regime', 'persona_type'],
      order: { razon_social: 'ASC' },
    });
  }

  async getSettings(tenantId: string, fiscalId: string): Promise<LedgerSettings | null> {
    await this.assertFiscal(tenantId, fiscalId);
    return this.dataSource
      .getRepository(LedgerSettings)
      .findOneBy({ tenant_id: tenantId, fiscal_configuration_id: fiscalId });
  }

  async requireSettings(tenantId: string, fiscalId: string): Promise<LedgerSettings> {
    const settings = await this.getSettings(tenantId, fiscalId);
    if (!settings) throw new BadRequestException('Primero inicia la contabilidad de esta razón social');
    return settings;
  }

  /** Crea el catálogo inicial y liga cada concepto con su cuenta. */
  async start(tenantId: string, userId: string, dto: SettingsDto): Promise<LedgerSettings> {
    if (await this.getSettings(tenantId, dto.fiscal_configuration_id)) {
      throw new ConflictException('Esta razón social ya tiene su contabilidad iniciada');
    }
    return this.dataSource.transaction(async (manager) => {
      const ids = new Map(BASE_CHART.map((account) => [account.code, randomUUID()]));
      const accounts: Partial<Record<LedgerConcept, string>> = {};
      const rows = BASE_CHART.map((base) => {
        const id = ids.get(base.code)!;
        const parent = base.code.includes('-') ? base.code.split('-')[0] : null;
        base.concepts?.forEach((concept) => (accounts[concept] = id));
        return {
          id,
          tenant_id: tenantId,
          fiscal_configuration_id: dto.fiscal_configuration_id,
          parent_id: parent ? (ids.get(parent) ?? null) : null,
          code: base.code,
          name: base.name,
          type: base.type,
          nature: base.nature,
          statement_section: base.section ?? null,
          sat_code: base.sat,
          is_postable: !!parent,
        };
      });
      await manager.insert(LedgerAccount, rows);
      return manager.save(
        manager.create(LedgerSettings, {
          tenant_id: tenantId,
          fiscal_configuration_id: dto.fiscal_configuration_id,
          cost_method: dto.cost_method ?? 'purchases',
          numbering: dto.numbering ?? 'month',
          customer_accounts: dto.customer_accounts ?? 'individual',
          vendor_accounts: dto.vendor_accounts ?? 'individual',
          accounts,
          rules: DEFAULT_RULES,
          updated_by: userId,
        }),
      );
    });
  }

  async updateSettings(tenantId: string, userId: string, dto: SettingsDto): Promise<LedgerSettings> {
    const settings = await this.requireSettings(tenantId, dto.fiscal_configuration_id);
    if (dto.numbering && dto.numbering !== settings.numbering) {
      const [used] = await this.dataSource.query(
        'SELECT 1 FROM gl_entries WHERE fiscal_configuration_id = ? AND number IS NOT NULL LIMIT 1',
        [settings.fiscal_configuration_id],
      );
      if (used) throw new BadRequestException('La numeración ya no se puede cambiar: hay pólizas contabilizadas');
    }
    if (dto.accounts) settings.accounts = await this.validAccounts(settings, dto.accounts);
    if (dto.rules) settings.rules = validRules(dto.rules);
    settings.cost_method = dto.cost_method ?? settings.cost_method;
    settings.numbering = dto.numbering ?? settings.numbering;
    settings.customer_accounts = dto.customer_accounts ?? settings.customer_accounts;
    settings.vendor_accounts = dto.vendor_accounts ?? settings.vendor_accounts;
    settings.updated_by = userId;
    return this.dataSource.getRepository(LedgerSettings).save(settings);
  }

  async listAccounts(tenantId: string, fiscalId: string): Promise<LedgerAccount[]> {
    await this.assertFiscal(tenantId, fiscalId);
    return this.dataSource.getRepository(LedgerAccount).find({
      where: { tenant_id: tenantId, fiscal_configuration_id: fiscalId },
      order: { code: 'ASC' },
    });
  }

  async saveAccount(tenantId: string, dto: SaveAccountDto, id?: string): Promise<LedgerAccount> {
    const settings = await this.requireSettings(tenantId, dto.fiscal_configuration_id);
    const repo = this.dataSource.getRepository(LedgerAccount);
    const scope = { tenant_id: tenantId, fiscal_configuration_id: dto.fiscal_configuration_id };
    const account = id ? await repo.findOneBy({ id, ...scope }) : repo.create(scope);
    if (!account) throw new NotFoundException('No se encontró la cuenta');

    const same = await repo.findOneBy({ code: dto.code, ...scope });
    if (same && same.id !== id) throw new ConflictException(`El código ${dto.code} ya lo usa ${same.name}`);
    if (dto.parent_id) await this.assertParent(scope, dto.parent_id, id);

    const isResult = ['income', 'cost', 'expense'].includes(dto.type);
    if (isResult && !dto.statement_section) {
      throw new BadRequestException('Elige en qué renglón del estado de resultados va la cuenta');
    }
    const mapped = !!id && Object.values(settings.accounts).includes(id);
    if (mapped && (!dto.is_postable || !dto.is_active)) {
      throw new BadRequestException('La cuenta se usa en la configuración de pólizas. Cámbiala ahí primero');
    }
    if (id && !dto.is_postable && account.is_postable) {
      const [used] = await this.dataSource.query('SELECT 1 FROM gl_entry_lines WHERE account_id = ? LIMIT 1', [id]);
      if (used) throw new BadRequestException('La cuenta ya tiene movimientos: no puede ser solo de agrupación');
    }
    Object.assign(account, {
      code: dto.code,
      name: dto.name.trim(),
      parent_id: dto.parent_id ?? null,
      type: dto.type,
      nature: dto.nature,
      statement_section: isResult ? dto.statement_section : null,
      sat_code: dto.sat_code || null,
      is_postable: dto.is_postable,
      is_active: dto.is_active,
    });
    return repo.save(account);
  }

  /** La cuenta que agrupa debe existir y no puede ser la misma cuenta ni una de sus hijas. */
  private async assertParent(
    scope: { tenant_id: string; fiscal_configuration_id: string },
    parentId: string,
    id?: string,
  ): Promise<void> {
    const repo = this.dataSource.getRepository(LedgerAccount);
    let current: string | null = parentId;
    for (let depth = 0; current && depth < 10; depth++) {
      if (current === id) throw new BadRequestException('Una cuenta no puede estar dentro de sí misma');
      const parent: LedgerAccount | null = await repo.findOneBy({ id: current, ...scope });
      if (!parent) throw new BadRequestException('La cuenta que agrupa no existe');
      current = parent.parent_id;
    }
  }

  private async validAccounts(
    settings: LedgerSettings,
    input: Partial<Record<LedgerConcept, string>>,
  ): Promise<Partial<Record<LedgerConcept, string>>> {
    const postable = new Set(
      (
        await this.dataSource.getRepository(LedgerAccount).find({
          where: { fiscal_configuration_id: settings.fiscal_configuration_id, is_postable: true, is_active: true },
          select: ['id'],
        })
      ).map((account) => account.id),
    );
    const result = { ...settings.accounts };
    for (const concept of LEDGER_CONCEPTS) {
      const id = input[concept];
      if (!id) continue;
      if (!postable.has(id)) throw new BadRequestException('Una de las cuentas elegidas no recibe movimientos');
      result[concept] = id;
    }
    return result;
  }
}

function validRules(input: LedgerRule[]): LedgerRule[] {
  return DEFAULT_RULES.map((base) => {
    const rule = input.find((item) => item?.key === base.key);
    if (!rule) return base;
    const concept = String(rule.concept ?? '').trim().slice(0, 120);
    return {
      key: base.key,
      enabled: rule.enabled === true,
      entry_type: ['journal', 'income', 'expense'].includes(rule.entry_type) ? rule.entry_type : base.entry_type,
      grouping: RULE_GROUPINGS[base.key].includes(rule.grouping) ? rule.grouping : base.grouping,
      detail: rule.detail === 'summary' ? 'summary' : 'document',
      concept: concept || base.concept,
    };
  });
}

/** Da la cuenta de cada concepto y crea las subcuentas de clientes y proveedores que falten. */
export class AccountResolver {
  private readonly parties = new Map<string, string>();
  private readonly nextCode = new Map<string, number>();
  private readonly created: LedgerAccount[] = [];
  private codes = new Set<string>();
  private accounts = new Map<string, LedgerAccount>();

  constructor(
    private readonly manager: EntityManager,
    private readonly settings: LedgerSettings,
  ) {}

  async load(): Promise<void> {
    const rows = await this.manager.findBy(LedgerAccount, {
      fiscal_configuration_id: this.settings.fiscal_configuration_id,
    });
    this.accounts = new Map(rows.map((row) => [row.id, row]));
    this.codes = new Set(rows.map((row) => row.code));
    for (const row of rows) {
      if (!row.party_id || !row.parent_id) continue;
      this.parties.set(`${row.parent_id}|${row.party_type}|${row.party_id}`, row.id);
      const sequence = Number(/-(\d+)$/.exec(row.code)?.[1] ?? 0);
      this.nextCode.set(row.parent_id, Math.max(this.nextCode.get(row.parent_id) ?? 0, sequence));
    }
  }

  resolve(concept: LedgerConcept, party: LedgerParty | null): string {
    const base = this.accounts.get(this.settings.accounts[concept] ?? '');
    if (!base) throw new BadRequestException('Falta elegir una cuenta en Configuración. Revisa la pestaña Cuentas');
    const mode = concept === 'customers' ? this.settings.customer_accounts : this.settings.vendor_accounts;
    if (!party || mode === 'single') return base.id;

    const key = `${base.id}|${party.type}|${party.id}`;
    const existing = this.parties.get(key);
    if (existing) return existing;

    let sequence = (this.nextCode.get(base.id) ?? 0) + 1;
    while (this.codes.has(`${base.code}-${String(sequence).padStart(4, '0')}`)) sequence++;
    this.nextCode.set(base.id, sequence);
    const account = this.manager.create(LedgerAccount, {
      id: randomUUID(),
      tenant_id: base.tenant_id,
      fiscal_configuration_id: base.fiscal_configuration_id,
      parent_id: base.id,
      code: `${base.code}-${String(sequence).padStart(4, '0')}`,
      name: party.name.slice(0, 160),
      type: base.type,
      nature: base.nature,
      sat_code: base.sat_code,
      is_postable: true,
      is_active: true,
      party_type: party.type,
      party_id: party.id,
    });
    this.created.push(account);
    this.codes.add(account.code);
    this.parties.set(key, account.id);
    return account.id;
  }

  /** Guarda de una vez las subcuentas nuevas. Va antes de guardar los movimientos. */
  async flush(): Promise<void> {
    if (this.created.length) await this.manager.insert(LedgerAccount, this.created.splice(0));
  }
}
