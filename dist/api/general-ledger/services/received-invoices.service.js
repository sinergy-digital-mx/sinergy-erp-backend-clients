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
var ReceivedInvoicesService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReceivedInvoicesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const ledger_settings_entity_1 = require("../../../entities/general-ledger/ledger-settings.entity");
const received_invoice_entity_1 = require("../../../entities/general-ledger/received-invoice.entity");
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
const ledger_postings_util_1 = require("../utils/ledger-postings.util");
const received_cfdi_util_1 = require("../utils/received-cfdi.util");
const ledger_automation_service_1 = require("./ledger-automation.service");
const ledger_expenses_service_1 = require("./ledger-expenses.service");
const ledger_setup_service_1 = require("./ledger-setup.service");
const CHUNK = 50;
let ReceivedInvoicesService = ReceivedInvoicesService_1 = class ReceivedInvoicesService {
    dataSource;
    setup;
    expenses;
    logger = new common_1.Logger(ReceivedInvoicesService_1.name);
    constructor(dataSource, setup, expenses) {
        this.dataSource = dataSource;
        this.setup = setup;
        this.expenses = expenses;
    }
    async list(tenantId, fiscalId, period) {
        await this.setup.assertFiscal(tenantId, fiscalId);
        const [year, month] = period.split('-').map(Number);
        const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const rows = await this.repo
            .createQueryBuilder('invoice')
            .where('invoice.tenant_id = :tenantId AND invoice.fiscal_configuration_id = :fiscalId', { tenantId, fiscalId })
            .andWhere('invoice.date BETWEEN :from AND :to', { from: `${period}-01`, to: `${period}-${last}` })
            .orderBy('invoice.date', 'DESC')
            .addOrderBy('invoice.name', 'ASC')
            .getMany();
        return this.withState(tenantId, rows);
    }
    async summary(tenantId, fiscalId, period) {
        await this.setup.assertFiscal(tenantId, fiscalId);
        const [year, month] = period.split('-').map(Number);
        const range = [`${period}-01`, `${period}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`];
        const [issued, received] = await Promise.all([
            this.dataSource.query(`SELECT tipo_comprobante AS type, currency, total, stamp_status = 'cancelled' OR sat_status = 'Cancelado' AS cancelled,
                IF(tipo_comprobante = 'P', xml_stamped, NULL) AS xml
         FROM electronic_invoices
         WHERE tenant_id = ? AND fiscal_configuration_id = ? AND stamped_at IS NOT NULL AND tipo_comprobante IN ('I', 'E', 'P')
           AND ${(0, unclosed_shift_alert_1.posCalendarDateSql)('stamped_at')} BETWEEN ? AND ?`, [tenantId, fiscalId, ...range]),
            this.dataSource.query(`SELECT type, currency, total, cancelled_at IS NOT NULL AS cancelled, NULL AS xml FROM sat_received_invoices
         WHERE tenant_id = ? AND fiscal_configuration_id = ? AND type IN ('I', 'E', 'P') AND date BETWEEN ? AND ?`, [tenantId, fiscalId, ...range]),
        ]);
        const totals = (rows) => ['I', 'E', 'P'].map((type) => {
            const result = { type, count: 0, total: 0, foreign: 0, cancelled: 0 };
            for (const row of rows.filter((item) => item.type === type)) {
                if (Number(row.cancelled)) {
                    result.cancelled++;
                    continue;
                }
                const { currency, total } = row.xml ? readTotal(row.xml, row) : row;
                result.count++;
                if (currency === 'MXN' || currency === 'XXX')
                    result.total = (0, ledger_postings_util_1.round2)(result.total + Number(total));
                else
                    result.foreign++;
            }
            return result;
        });
        return { issued: totals(issued), received: totals(received) };
    }
    async preview(tenantId, fiscalId, uuids) {
        const invoices = await this.active(tenantId, fiscalId, uuids);
        const items = await this.expenses.preview(tenantId, fiscalId, invoices.map(asFile));
        return Promise.all(items.map(async (item) => ({
            ...item,
            paid_on: item.cfdi && !item.error ? await this.paidOn(fiscalId, item.cfdi) : null,
        })));
    }
    async save(tenantId, userId, fiscalId, rawItems) {
        let uuids;
        try {
            uuids = JSON.parse(rawItems).map((item) => String(item.uuid));
        }
        catch {
            throw new common_1.BadRequestException('Elige al menos una factura');
        }
        const invoices = await this.active(tenantId, fiscalId, uuids);
        return this.expenses.save(tenantId, userId, fiscalId, invoices.map(asFile), rawItems);
    }
    async dismiss(tenantId, fiscalId, uuids, dismissed) {
        await this.repo.update({ tenant_id: tenantId, fiscal_configuration_id: fiscalId, uuid: (0, typeorm_1.In)(uuids.map((uuid) => uuid.toUpperCase())) }, { dismissed_at: dismissed ? new Date() : null });
    }
    async xml(tenantId, fiscalId, uuid) {
        const [invoice] = await this.withXml(tenantId, fiscalId, [uuid]);
        return { filename: `${invoice.rfc}_${invoice.uuid}.xml`, content: invoice.xml };
    }
    async store(connection, rfc, files) {
        const rows = [];
        for (const xml of files) {
            try {
                const { receiver_rfc, ...summary } = (0, received_cfdi_util_1.summarizeReceived)(xml);
                if (receiver_rfc !== rfc || summary.type === 'N')
                    continue;
                rows.push({
                    ...summary,
                    xml,
                    tenant_id: connection.tenant_id,
                    fiscal_configuration_id: connection.fiscal_configuration_id,
                });
            }
            catch (error) {
                this.logger.warn(`Comprobante ilegible en ${connection.fiscal_configuration_id}: ${error.message}`);
            }
        }
        for (let index = 0; index < rows.length; index += CHUNK) {
            await this.repo.createQueryBuilder().insert().values(rows.slice(index, index + CHUNK)).orIgnore().updateEntity(false).execute();
        }
        return rows.length;
    }
    async markCancelled(connection, lines) {
        const uuids = lines
            .map((line) => line.split('~'))
            .filter((fields) => fields.length > 10 && fields[10].trim() === '0')
            .map((fields) => fields[0].trim().toUpperCase());
        for (let index = 0; index < uuids.length; index += 500) {
            await this.repo
                .createQueryBuilder()
                .update()
                .set({ cancelled_at: new Date() })
                .where('fiscal_configuration_id = :fiscalId AND cancelled_at IS NULL AND uuid IN (:...uuids)', {
                fiscalId: connection.fiscal_configuration_id,
                uuids: uuids.slice(index, index + 500),
            })
                .execute();
        }
    }
    async autoDraft(connection, today) {
        const { tenant_id: tenantId, fiscal_configuration_id: fiscalId } = connection;
        if (!(await this.dataSource.getRepository(ledger_settings_entity_1.LedgerSettings).existsBy({ fiscal_configuration_id: fiscalId })))
            return 0;
        let drafts = 0;
        for (const period of (0, ledger_automation_service_1.periodsToGenerate)(today)) {
            const pending = (await this.list(tenantId, fiscalId, period)).filter((row) => row.state === 'pending');
            for (let index = 0; index < pending.length; index += CHUNK) {
                const items = await this.preview(tenantId, fiscalId, pending.slice(index, index + CHUNK).map((row) => row.uuid));
                for (const { cfdi, error, account_id, paid_on } of items) {
                    if (!cfdi || error || !account_id || !paid_on)
                        continue;
                    const choice = {
                        uuid: cfdi.uuid,
                        account_id,
                        paid_on,
                        paid_with: cfdi.payment_form === '01' ? 'cash' : 'bank',
                        operation: cfdi.tax_detail.operation,
                    };
                    try {
                        await this.save(tenantId, null, fiscalId, JSON.stringify([choice]));
                        drafts++;
                    }
                    catch (failure) {
                        this.logger.warn(`Gasto ${cfdi.uuid}: ${failure.message}`);
                    }
                }
            }
        }
        return drafts;
    }
    get repo() {
        return this.dataSource.getRepository(received_invoice_entity_1.ReceivedInvoice);
    }
    async withState(tenantId, rows) {
        if (!rows.length)
            return [];
        const [documents, vendors] = await Promise.all([
            this.dataSource.query(`SELECT source_id, entry_id FROM gl_entry_documents
         WHERE source_type = 'received_cfdi' AND active_key = 1 AND source_id IN (?)`, [rows.map((row) => row.uuid)]),
            this.dataSource.query('SELECT DISTINCT UPPER(rfc) AS rfc FROM vendors WHERE tenant_id = ? AND rfc IN (?)', [
                tenantId,
                [...new Set(rows.map((row) => row.rfc))],
            ]),
        ]);
        const entries = new Map(documents.map((document) => [document.source_id, document.entry_id]));
        const vendorRfcs = new Set(vendors.map((vendor) => vendor.rfc));
        return rows.map((row) => ({
            uuid: row.uuid,
            type: row.type,
            date: row.date,
            folio: row.folio,
            rfc: row.rfc,
            name: row.name,
            description: row.description,
            payment_method: row.payment_method,
            currency: row.currency,
            total: Number(row.total),
            state: stateOf(row, entries.has(row.uuid), vendorRfcs.has(row.rfc)),
            entry_id: entries.get(row.uuid) ?? null,
        }));
    }
    async withXml(tenantId, fiscalId, uuids) {
        const rows = await this.repo
            .createQueryBuilder('invoice')
            .addSelect('invoice.xml')
            .where('invoice.tenant_id = :tenantId AND invoice.fiscal_configuration_id = :fiscalId', { tenantId, fiscalId })
            .andWhere('invoice.uuid IN (:...uuids)', { uuids: uuids.length ? uuids.map((uuid) => uuid.toUpperCase()) : [''] })
            .getMany();
        if (!rows.length)
            throw new common_1.NotFoundException('No se encontró la factura');
        return rows;
    }
    async active(tenantId, fiscalId, uuids) {
        const rows = await this.withXml(tenantId, fiscalId, uuids);
        const cancelled = rows.find((row) => row.cancelled_at);
        if (cancelled)
            throw new common_1.BadRequestException(`${cancelled.name} ${cancelled.folio}: el proveedor la canceló`);
        return rows;
    }
    async paidOn(fiscalId, cfdi) {
        if (cfdi.payment_method !== 'PPD')
            return cfdi.date;
        const complements = await this.repo
            .createQueryBuilder('invoice')
            .addSelect('invoice.xml')
            .where('invoice.fiscal_configuration_id = :fiscalId AND invoice.type = :type AND invoice.rfc = :rfc', {
            fiscalId,
            type: 'P',
            rfc: cfdi.rfc,
        })
            .andWhere('invoice.cancelled_at IS NULL AND invoice.date >= :date', { date: cfdi.date })
            .andWhere('invoice.xml LIKE :uuid', { uuid: `%${cfdi.uuid}%` })
            .getMany();
        return complements.map((invoice) => (0, received_cfdi_util_1.settledOn)(invoice.xml, cfdi.uuid)).find(Boolean) ?? null;
    }
};
exports.ReceivedInvoicesService = ReceivedInvoicesService;
exports.ReceivedInvoicesService = ReceivedInvoicesService = ReceivedInvoicesService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_setup_service_1.LedgerSetupService,
        ledger_expenses_service_1.LedgerExpensesService])
], ReceivedInvoicesService);
function stateOf(invoice, recorded, isVendor) {
    if (invoice.cancelled_at)
        return 'cancelled';
    if (recorded)
        return 'recorded';
    if (invoice.dismissed_at)
        return 'dismissed';
    if (invoice.type !== 'I')
        return 'other';
    return isVendor ? 'purchase' : 'pending';
}
const asFile = (invoice) => ({
    originalname: `${invoice.uuid}.xml`,
    buffer: Buffer.from(invoice.xml, 'utf8'),
});
function readTotal(xml, fallback) {
    try {
        return (0, received_cfdi_util_1.summarizeReceived)(xml);
    }
    catch {
        return fallback;
    }
}
//# sourceMappingURL=received-invoices.service.js.map