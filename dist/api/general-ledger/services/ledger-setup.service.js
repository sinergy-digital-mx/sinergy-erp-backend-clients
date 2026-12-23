"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountResolver = exports.LedgerSetupService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const fiscal_configuration_entity_1 = require("../../../entities/billing/fiscal-configuration.entity");
const ledger_account_entity_1 = require("../../../entities/general-ledger/ledger-account.entity");
const ledger_settings_entity_1 = require("../../../entities/general-ledger/ledger-settings.entity");
const general_ledger_constants_1 = require("../general-ledger.constants");
let LedgerSetupService = class LedgerSetupService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async assertFiscal(tenantId, fiscalId) {
        const fiscal = await this.dataSource.getRepository(fiscal_configuration_entity_1.FiscalConfiguration).findOne({
            where: { id: fiscalId, tenant_id: tenantId },
            select: ['id', 'razon_social', 'rfc'],
        });
        if (!fiscal)
            throw new common_1.NotFoundException('No se encontró la razón social');
        return fiscal;
    }
    listFiscals(tenantId) {
        return this.dataSource.getRepository(fiscal_configuration_entity_1.FiscalConfiguration).find({
            where: { tenant_id: tenantId, status: 'active' },
            select: ['id', 'razon_social', 'rfc', 'fiscal_regime', 'persona_type'],
            order: { razon_social: 'ASC' },
        });
    }
    async getSettings(tenantId, fiscalId) {
        await this.assertFiscal(tenantId, fiscalId);
        return this.dataSource
            .getRepository(ledger_settings_entity_1.LedgerSettings)
            .findOneBy({ tenant_id: tenantId, fiscal_configuration_id: fiscalId });
    }
    async requireSettings(tenantId, fiscalId) {
        const settings = await this.getSettings(tenantId, fiscalId);
        if (!settings)
            throw new common_1.BadRequestException('Primero inicia la contabilidad de esta razón social');
        return settings;
    }
    async start(tenantId, userId, dto) {
        if (await this.getSettings(tenantId, dto.fiscal_configuration_id)) {
            throw new common_1.ConflictException('Esta razón social ya tiene su contabilidad iniciada');
        }
        return this.dataSource.transaction(async (manager) => {
            const ids = new Map(general_ledger_constants_1.BASE_CHART.map((account) => [account.code, (0, crypto_1.randomUUID)()]));
            const accounts = {};
            const rows = general_ledger_constants_1.BASE_CHART.map((base) => {
                const id = ids.get(base.code);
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
            await manager.insert(ledger_account_entity_1.LedgerAccount, rows);
            return manager.save(manager.create(ledger_settings_entity_1.LedgerSettings, {
                tenant_id: tenantId,
                fiscal_configuration_id: dto.fiscal_configuration_id,
                cost_method: dto.cost_method ?? 'purchases',
                numbering: dto.numbering ?? 'month',
                customer_accounts: dto.customer_accounts ?? 'individual',
                vendor_accounts: dto.vendor_accounts ?? 'individual',
                accounts,
                rules: general_ledger_constants_1.DEFAULT_RULES,
                updated_by: userId,
            }));
        });
    }
    async updateSettings(tenantId, userId, dto) {
        const settings = await this.requireSettings(tenantId, dto.fiscal_configuration_id);
        if (dto.numbering && dto.numbering !== settings.numbering) {
            const [used] = await this.dataSource.query('SELECT 1 FROM gl_entries WHERE fiscal_configuration_id = ? AND number IS NOT NULL LIMIT 1', [settings.fiscal_configuration_id]);
            if (used)
                throw new common_1.BadRequestException('La numeración ya no se puede cambiar: hay pólizas contabilizadas');
        }
        if (dto.accounts)
            settings.accounts = await this.validAccounts(settings, dto.accounts);
        if (dto.rules)
            settings.rules = validRules(dto.rules);
        settings.cost_method = dto.cost_method ?? settings.cost_method;
        settings.numbering = dto.numbering ?? settings.numbering;
        settings.customer_accounts = dto.customer_accounts ?? settings.customer_accounts;
        settings.vendor_accounts = dto.vendor_accounts ?? settings.vendor_accounts;
        settings.updated_by = userId;
        return this.dataSource.getRepository(ledger_settings_entity_1.LedgerSettings).save(settings);
    }
    async listAccounts(tenantId, fiscalId) {
        await this.assertFiscal(tenantId, fiscalId);
        return this.dataSource.getRepository(ledger_account_entity_1.LedgerAccount).find({
            where: { tenant_id: tenantId, fiscal_configuration_id: fiscalId },
            order: { code: 'ASC' },
        });
    }
    async saveAccount(tenantId, dto, id) {
        const settings = await this.requireSettings(tenantId, dto.fiscal_configuration_id);
        const repo = this.dataSource.getRepository(ledger_account_entity_1.LedgerAccount);
        const scope = { tenant_id: tenantId, fiscal_configuration_id: dto.fiscal_configuration_id };
        const account = id ? await repo.findOneBy({ id, ...scope }) : repo.create(scope);
        if (!account)
            throw new common_1.NotFoundException('No se encontró la cuenta');
        const same = await repo.findOneBy({ code: dto.code, ...scope });
        if (same && same.id !== id)
            throw new common_1.ConflictException(`El código ${dto.code} ya lo usa ${same.name}`);
        if (dto.parent_id)
            await this.assertParent(scope, dto.parent_id, id);
        const isResult = ['income', 'cost', 'expense'].includes(dto.type);
        if (isResult && !dto.statement_section) {
            throw new common_1.BadRequestException('Elige en qué renglón del estado de resultados va la cuenta');
        }
        const mapped = !!id && Object.values(settings.accounts).includes(id);
        if (mapped && (!dto.is_postable || !dto.is_active)) {
            throw new common_1.BadRequestException('La cuenta se usa en la configuración de pólizas. Cámbiala ahí primero');
        }
        if (id && !dto.is_postable && account.is_postable) {
            const [used] = await this.dataSource.query('SELECT 1 FROM gl_entry_lines WHERE account_id = ? LIMIT 1', [id]);
            if (used)
                throw new common_1.BadRequestException('La cuenta ya tiene movimientos: no puede ser solo de agrupación');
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
    async assertParent(scope, parentId, id) {
        const repo = this.dataSource.getRepository(ledger_account_entity_1.LedgerAccount);
        let current = parentId;
        for (let depth = 0; current && depth < 10; depth++) {
            if (current === id)
                throw new common_1.BadRequestException('Una cuenta no puede estar dentro de sí misma');
            const parent = await repo.findOneBy({ id: current, ...scope });
            if (!parent)
                throw new common_1.BadRequestException('La cuenta que agrupa no existe');
            current = parent.parent_id;
        }
    }
    async validAccounts(settings, input) {
        const postable = new Set((await this.dataSource.getRepository(ledger_account_entity_1.LedgerAccount).find({
            where: { fiscal_configuration_id: settings.fiscal_configuration_id, is_postable: true, is_active: true },
            select: ['id'],
        })).map((account) => account.id));
        const result = { ...settings.accounts };
        for (const concept of general_ledger_constants_1.LEDGER_CONCEPTS) {
            const id = input[concept];
            if (!id)
                continue;
            if (!postable.has(id))
                throw new common_1.BadRequestException('Una de las cuentas elegidas no recibe movimientos');
            result[concept] = id;
        }
        return result;
    }
};
exports.LedgerSetupService = LedgerSetupService;
exports.LedgerSetupService = LedgerSetupService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], LedgerSetupService);
function validRules(input) {
    return general_ledger_constants_1.DEFAULT_RULES.map((base) => {
        const rule = input.find((item) => item?.key === base.key);
        if (!rule)
            return base;
        const concept = String(rule.concept ?? '').trim().slice(0, 120);
        return {
            key: base.key,
            enabled: rule.enabled === true,
            entry_type: ['journal', 'income', 'expense'].includes(rule.entry_type) ? rule.entry_type : base.entry_type,
            grouping: general_ledger_constants_1.RULE_GROUPINGS[base.key].includes(rule.grouping) ? rule.grouping : base.grouping,
            detail: rule.detail === 'summary' ? 'summary' : 'document',
            concept: concept || base.concept,
        };
    });
}
class AccountResolver {
    manager;
    settings;
    parties = new Map();
    nextCode = new Map();
    created = [];
    codes = new Set();
    accounts = new Map();
    constructor(manager, settings) {
        this.manager = manager;
        this.settings = settings;
    }
    async load() {
        const rows = await this.manager.findBy(ledger_account_entity_1.LedgerAccount, {
            fiscal_configuration_id: this.settings.fiscal_configuration_id,
        });
        this.accounts = new Map(rows.map((row) => [row.id, row]));
        this.codes = new Set(rows.map((row) => row.code));
        for (const row of rows) {
            if (!row.party_id || !row.parent_id)
                continue;
            this.parties.set(`${row.parent_id}|${row.party_type}|${row.party_id}`, row.id);
            const sequence = Number(/-(\d+)$/.exec(row.code)?.[1] ?? 0);
            this.nextCode.set(row.parent_id, Math.max(this.nextCode.get(row.parent_id) ?? 0, sequence));
        }
    }
    resolve(concept, party) {
        const base = this.accounts.get(this.settings.accounts[concept] ?? '');
        if (!base)
            throw new common_1.BadRequestException('Falta elegir una cuenta en Configuración. Revisa la pestaña Cuentas');
        const mode = concept === 'customers' ? this.settings.customer_accounts : this.settings.vendor_accounts;
        if (!party || mode === 'single')
            return base.id;
        const key = `${base.id}|${party.type}|${party.id}`;
        const existing = this.parties.get(key);
        if (existing)
            return existing;
        let sequence = (this.nextCode.get(base.id) ?? 0) + 1;
        while (this.codes.has(`${base.code}-${String(sequence).padStart(4, '0')}`))
            sequence++;
        this.nextCode.set(base.id, sequence);
        const account = this.manager.create(ledger_account_entity_1.LedgerAccount, {
            id: (0, crypto_1.randomUUID)(),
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
    async flush() {
        if (this.created.length)
            await this.manager.insert(ledger_account_entity_1.LedgerAccount, this.created.splice(0));
    }
}
exports.AccountResolver = AccountResolver;
//# sourceMappingURL=ledger-setup.service.js.map