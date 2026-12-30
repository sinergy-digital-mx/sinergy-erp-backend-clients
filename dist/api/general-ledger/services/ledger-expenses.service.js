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
exports.LedgerExpensesService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const ledger_account_entity_1 = require("../../../entities/general-ledger/ledger-account.entity");
const ledger_entry_document_entity_1 = require("../../../entities/general-ledger/ledger-entry-document.entity");
const received_invoice_entity_1 = require("../../../entities/general-ledger/received-invoice.entity");
const invoice_owner_util_1 = require("../../electronic-invoicing/utils/invoice-owner.util");
const received_cfdi_util_1 = require("../utils/received-cfdi.util");
const ledger_entries_service_1 = require("./ledger-entries.service");
const ledger_setup_service_1 = require("./ledger-setup.service");
const SOURCE = 'received_cfdi';
const OPERATIONS = ['02', '03', '06', '85'];
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
let LedgerExpensesService = class LedgerExpensesService {
    dataSource;
    setup;
    entries;
    constructor(dataSource, setup, entries) {
        this.dataSource = dataSource;
        this.setup = setup;
        this.entries = entries;
    }
    async preview(tenantId, fiscalId, files) {
        await this.setup.requireSettings(tenantId, fiscalId);
        const fiscal = await this.setup.assertFiscal(tenantId, fiscalId);
        const companies = await this.dataSource.query('SELECT rfc, razon_social FROM fiscal_configurations WHERE tenant_id = ?', [tenantId]);
        const seen = new Set();
        const items = files.map((file) => {
            const item = { file: fileName(file.originalname), error: null, cfdi: null, account_id: null, is_vendor: false };
            try {
                const cfdi = (0, received_cfdi_util_1.parseReceivedCfdi)(file.buffer.toString('utf8'));
                const wrong = wrongOwner(cfdi, fiscal, companies);
                if (wrong)
                    return { ...item, cfdi, error: wrong };
                if (seen.has(cfdi.uuid))
                    return { ...item, cfdi, error: 'La subiste dos veces' };
                seen.add(cfdi.uuid);
                return { ...item, cfdi };
            }
            catch (error) {
                return { ...item, error: error.message };
            }
        });
        const cfdis = items.filter((item) => item.cfdi && !item.error).map((item) => item.cfdi);
        if (!cfdis.length)
            return items;
        const [used, accounts, vendors] = await Promise.all([
            this.usedUuids(cfdis.map((cfdi) => cfdi.uuid)),
            this.lastAccounts(fiscalId, [...new Set(cfdis.map((cfdi) => cfdi.rfc))]),
            this.dataSource.query('SELECT DISTINCT UPPER(rfc) AS rfc FROM vendors WHERE tenant_id = ? AND rfc IN (?)', [
                tenantId,
                cfdis.map((cfdi) => cfdi.rfc),
            ]),
        ]);
        const vendorRfcs = new Set(vendors.map((vendor) => vendor.rfc));
        return items.map((item) => {
            if (!item.cfdi || item.error)
                return item;
            return {
                ...item,
                error: used.has(item.cfdi.uuid) ? 'Ya está en una póliza' : null,
                account_id: accounts.get(item.cfdi.rfc) ?? null,
                is_vendor: vendorRfcs.has(item.cfdi.rfc),
            };
        });
    }
    async save(tenantId, userId, fiscalId, files, rawItems) {
        const settings = await this.setup.requireSettings(tenantId, fiscalId);
        const choices = parseChoices(rawItems);
        const previews = await this.preview(tenantId, fiscalId, files);
        const selected = choices.map((choice) => {
            const item = previews.find((preview) => preview.cfdi?.uuid === choice.uuid && !preview.error);
            if (!item) {
                const failed = previews.find((preview) => preview.cfdi?.uuid === choice.uuid);
                throw new common_1.BadRequestException(failed ? `${failed.cfdi.folio}: ${failed.error}` : 'Falta el XML de una factura');
            }
            if (choice.paid_on.slice(0, 7) < item.cfdi.date.slice(0, 7)) {
                throw new common_1.BadRequestException(`${item.cfdi.folio}: el pago no puede ser de un mes anterior a la factura`);
            }
            return { choice, cfdi: item.cfdi };
        });
        await this.assertAccounts(fiscalId, choices);
        let saved = 0;
        for (const { choice, cfdi } of selected) {
            try {
                await this.createEntry(tenantId, userId, settings, choice, cfdi);
                const file = files.find((_, index) => previews[index].cfdi?.uuid === cfdi.uuid);
                if (file)
                    await this.keepXml(tenantId, fiscalId, file.buffer.toString('utf8'));
                saved++;
            }
            catch (error) {
                if (!saved)
                    throw error;
                throw new common_1.BadRequestException(`Se guardaron ${saved} de ${selected.length}. ${cfdi.folio}: ${error.message}`);
            }
        }
        return { entries: saved };
    }
    async keepXml(tenantId, fiscalId, xml) {
        const { receiver_rfc, ...values } = (0, received_cfdi_util_1.summarizeReceived)(xml);
        await this.dataSource
            .getRepository(received_invoice_entity_1.ReceivedInvoice)
            .createQueryBuilder()
            .insert()
            .values({ ...values, xml, tenant_id: tenantId, fiscal_configuration_id: fiscalId })
            .orIgnore()
            .updateEntity(false)
            .execute();
    }
    async createEntry(tenantId, userId, settings, choice, cfdi) {
        const money = settings.accounts[choice.paid_with === 'cash' ? 'cash' : 'bank_transfer'];
        const incomeTaxCode = choice.operation === '06' ? '216-003' : '216-004';
        const lines = [
            { account_id: choice.account_id, debit: cfdi.expense, credit: 0 },
            { account_id: settings.accounts.input_vat_paid, debit: cfdi.vat, credit: 0 },
            { account_id: money, debit: 0, credit: cfdi.total },
        ];
        if (cfdi.vat_withheld) {
            lines.push({ account_id: await this.setup.ensureAccount(settings, '216-010'), debit: 0, credit: cfdi.vat_withheld });
        }
        if (cfdi.income_tax_withheld) {
            lines.push({
                account_id: await this.setup.ensureAccount(settings, incomeTaxCode),
                debit: 0,
                credit: cfdi.income_tax_withheld,
            });
        }
        await this.entries.createWithDocument(tenantId, userId, {
            fiscal_configuration_id: settings.fiscal_configuration_id,
            type: 'expense',
            date: choice.paid_on,
            concept: cfdi.name.toUpperCase().slice(0, 200),
            lines: lines
                .filter((line) => line.debit || line.credit)
                .map((line) => ({ ...line, reference: cfdi.folio.slice(0, 60), description: cfdi.description || cfdi.name.slice(0, 200) })),
        }, {
            id: (0, crypto_1.randomUUID)(),
            source_type: SOURCE,
            source_id: cfdi.uuid,
            active_key: 1,
            date: cfdi.date,
            folio: cfdi.folio.slice(0, 60),
            invoice_folio: cfdi.folio.slice(0, 60),
            uuid: cfdi.uuid,
            rfc: cfdi.rfc,
            name: cfdi.name.slice(0, 200),
            total: cfdi.total,
            tax_detail: { ...cfdi.tax_detail, operation: choice.operation },
        });
    }
    async usedUuids(uuids) {
        const rows = await this.dataSource
            .getRepository(ledger_entry_document_entity_1.LedgerEntryDocument)
            .find({ where: { source_type: SOURCE, source_id: (0, typeorm_1.In)(uuids), active_key: 1 }, select: ['id', 'source_id'] });
        return new Set(rows.map((row) => row.source_id));
    }
    async lastAccounts(fiscalId, rfcs) {
        const rows = await this.dataSource.query(`SELECT d.rfc, l.account_id
       FROM gl_entry_documents d
       JOIN gl_entries e ON e.id = d.entry_id AND e.status <> 'cancelled'
       JOIN gl_entry_lines l ON l.entry_id = e.id AND l.line_number = 1
       JOIN gl_accounts a ON a.id = l.account_id AND a.is_active = 1 AND a.is_postable = 1
       WHERE e.fiscal_configuration_id = ? AND d.source_type = ? AND d.rfc IN (?)
       ORDER BY e.date, e.created_at`, [fiscalId, SOURCE, rfcs]);
        return new Map(rows.map((row) => [row.rfc, row.account_id]));
    }
    async assertAccounts(fiscalId, choices) {
        const ids = [...new Set(choices.map((choice) => choice.account_id))];
        const valid = await this.dataSource.getRepository(ledger_account_entity_1.LedgerAccount).countBy({
            id: (0, typeorm_1.In)(ids),
            fiscal_configuration_id: fiscalId,
            is_postable: true,
            is_active: true,
        });
        if (valid !== ids.length)
            throw new common_1.BadRequestException('Elige a qué cuenta va cada gasto');
    }
};
exports.LedgerExpensesService = LedgerExpensesService;
exports.LedgerExpensesService = LedgerExpensesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_setup_service_1.LedgerSetupService,
        ledger_entries_service_1.LedgerEntriesService])
], LedgerExpensesService);
function wrongOwner(cfdi, fiscal, companies) {
    const receiver = (0, invoice_owner_util_1.cleanRfc)(cfdi.receiver_rfc);
    if (receiver === (0, invoice_owner_util_1.cleanRfc)(fiscal.rfc))
        return null;
    const issuer = companies.find((company) => (0, invoice_owner_util_1.cleanRfc)(company.rfc) === (0, invoice_owner_util_1.cleanRfc)(cfdi.rfc));
    if (issuer)
        return `La emitió ${issuer.razon_social}: es una venta, no un gasto`;
    const own = companies.find((company) => (0, invoice_owner_util_1.cleanRfc)(company.rfc) === receiver);
    if (own)
        return `Es de ${own.razon_social}, no de ${fiscal.razon_social}. Cambia de razón social arriba y súbela ahí`;
    return `Está a nombre de ${receiver}, no de ${fiscal.razon_social} (${fiscal.rfc})`;
}
function parseChoices(raw) {
    let items;
    try {
        items = JSON.parse(raw);
    }
    catch {
        items = [];
    }
    if (!Array.isArray(items) || !items.length)
        throw new common_1.BadRequestException('Elige al menos una factura');
    for (const item of items) {
        if (!item?.account_id)
            throw new common_1.BadRequestException('Elige a qué cuenta va cada gasto');
        if (!DATE.test(item.paid_on ?? ''))
            throw new common_1.BadRequestException('Revisa la fecha de pago');
        if (!['bank', 'cash'].includes(item.paid_with))
            throw new common_1.BadRequestException('Elige con qué se pagó');
        if (!OPERATIONS.includes(item.operation))
            throw new common_1.BadRequestException('El tipo de gasto no es válido');
    }
    return items;
}
const fileName = (name) => Buffer.from(name, 'latin1').toString('utf8').slice(0, 120);
//# sourceMappingURL=ledger-expenses.service.js.map