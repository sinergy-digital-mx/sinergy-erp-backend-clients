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
exports.LedgerPayablesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const excel_export_util_1 = require("../../../common/utils/excel-export.util");
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
const purchase_order_payable_total_util_1 = require("../../purchase-orders/utils/purchase-order-payable-total.util");
const agent_loop_service_1 = require("../../ai/services/agent-loop.service");
const ledger_postings_util_1 = require("../utils/ledger-postings.util");
const payables_util_1 = require("../utils/payables.util");
const ledger_setup_service_1 = require("./ledger-setup.service");
const ledger_source_service_1 = require("./ledger-source.service");
const BUCKET_LABELS = {
    late_7: 'Vencido de 1 a 7 días',
    late_14: 'Vencido de 8 a 14 días',
    late_21: 'Vencido de 15 a 21 días',
    late_more: 'Vencido de más de 21 días',
    soon: 'Vence en 10 días o menos',
    later: 'Vence después',
    no_date: 'Sin plazo',
};
let LedgerPayablesService = class LedgerPayablesService {
    dataSource;
    setup;
    constructor(dataSource, setup) {
        this.dataSource = dataSource;
        this.setup = setup;
    }
    async list(tenantId, fiscalId) {
        await this.setup.assertFiscal(tenantId, fiscalId);
        const today = (0, agent_loop_service_1.todayInTijuana)().date;
        const [orders, invoices, balances] = await Promise.all([
            this.purchases(tenantId, fiscalId),
            this.invoices(tenantId, fiscalId),
            this.balances(fiscalId),
        ]);
        const vendors = new Map();
        const add = (vendor, item) => {
            const key = vendor.id ?? vendor.rfc ?? vendor.name;
            if (!vendors.has(key)) {
                vendors.set(key, {
                    key,
                    vendor_id: vendor.id,
                    name: vendor.name,
                    rfc: vendor.rfc,
                    pending: 0,
                    pending_usd: 0,
                    overdue: 0,
                    buckets: (0, payables_util_1.sumBuckets)([]),
                    ledger_balance: vendor.id ? (balances.get(vendor.id) ?? null) : null,
                    items: [],
                });
            }
            vendors.get(key).items.push({ ...item, ...(0, payables_util_1.bucketOf)(item.due_date, today) });
        };
        for (const row of orders) {
            const total = (0, ledger_postings_util_1.round2)((0, purchase_order_payable_total_util_1.resolvePurchaseOrderPayableTotal)(row));
            const paid = (0, ledger_postings_util_1.round2)(Number(row.paid ?? 0));
            const pending = (0, ledger_postings_util_1.round2)(total - paid);
            if (pending < 0.01)
                continue;
            add({ id: row.vendor_id, name: row.vendor_name ?? 'Proveedor sin nombre', rfc: row.vendor_rfc || null }, {
                id: row.id,
                kind: 'purchase',
                folio: row.folio,
                invoice_folio: row.invoice_folio || row.vendor_invoice_number || null,
                uuid: row.uuid ?? null,
                payment_method: row.payment_method ?? null,
                date: row.received_on,
                due_date: (0, payables_util_1.dueDate)({
                    method: row.payment_method ?? null,
                    invoiced_on: row.invoiced_on ?? row.received_on,
                    credit_from: row.received_on,
                    credit_days: Number(row.credit_days ?? 0),
                }),
                currency: row.payment_currency || 'MXN',
                total,
                paid,
                pending,
            });
        }
        for (const row of invoices) {
            add({ id: row.vendor_id, name: row.vendor_name || row.name, rfc: row.rfc }, {
                id: row.uuid,
                kind: 'invoice',
                folio: row.folio ?? row.uuid.slice(0, 8),
                invoice_folio: row.folio,
                uuid: row.uuid,
                payment_method: row.payment_method,
                date: row.date,
                due_date: (0, payables_util_1.dueDate)({
                    method: row.payment_method,
                    invoiced_on: row.date,
                    credit_from: row.date,
                    credit_days: row.credit_days === null ? null : Number(row.credit_days),
                }),
                currency: row.currency,
                total: Number(row.total),
                paid: 0,
                pending: Number(row.total),
            });
        }
        const rows = [...vendors.values()].map((vendor) => {
            const items = vendor.items.sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));
            const sum = (currency) => (0, ledger_postings_util_1.round2)(items.filter((item) => item.currency === currency).reduce((total, item) => total + item.pending, 0));
            const overdue = sumOf(items.filter((item) => item.days_late));
            return { ...vendor, items, overdue, pending: sum('MXN'), pending_usd: sum('USD'), buckets: (0, payables_util_1.sumBuckets)(items) };
        });
        rows.sort((a, b) => b.overdue - a.overdue || b.pending - a.pending || a.name.localeCompare(b.name));
        const all = rows.flatMap((row) => row.items);
        const cash = all.filter((item) => item.payment_method === 'PUE');
        return {
            today,
            vendors: rows,
            summary: {
                pending: (0, ledger_postings_util_1.round2)(rows.reduce((sum, row) => sum + row.pending, 0)),
                pending_usd: (0, ledger_postings_util_1.round2)(rows.reduce((sum, row) => sum + row.pending_usd, 0)),
                overdue: (0, ledger_postings_util_1.round2)(rows.reduce((sum, row) => sum + row.overdue, 0)),
                buckets: (0, payables_util_1.sumBuckets)(all),
                cash_invoices: { count: cash.length, total: sumOf(cash), late: cash.filter((item) => item.days_late).length },
            },
        };
    }
    async exportExcel(tenantId, fiscalId, key) {
        const [fiscal, { vendors, today }] = await Promise.all([this.setup.assertFiscal(tenantId, fiscalId), this.list(tenantId, fiscalId)]);
        const selected = key ? vendors.filter((vendor) => vendor.key === key) : vendors;
        const subtitle = (0, excel_export_util_1.buildExportSubtitle)([`${fiscal.razon_social} · ${fiscal.rfc}`, `Al ${(0, ledger_postings_util_1.shortDate)(today)}`]);
        const buffer = await (0, excel_export_util_1.buildStyledExcelWorkbook)([
            {
                sheetName: 'Facturas',
                title: key && selected[0] ? `Lo que se debe a ${selected[0].name}` : 'Cuentas por pagar',
                subtitle,
                columns: [
                    { header: 'Proveedor', key: 'vendor', width: 40 },
                    { header: 'RFC', key: 'rfc', width: 16 },
                    { header: 'Compra', key: 'folio', width: 16 },
                    { header: 'Factura', key: 'invoice', width: 18 },
                    { header: 'Tipo', key: 'method', width: 12 },
                    { header: 'Fecha', key: 'date', width: 12 },
                    { header: 'Vence', key: 'due', width: 12 },
                    { header: 'Días de atraso', key: 'late', width: 14, type: 'integer' },
                    { header: 'Situación', key: 'bucket', width: 18 },
                    { header: 'Moneda', key: 'currency', width: 9 },
                    { header: 'Total', key: 'total', width: 15, type: 'currency' },
                    { header: 'Pagado', key: 'paid', width: 15, type: 'currency' },
                    { header: 'Por pagar', key: 'pending', width: 15, type: 'currency' },
                ],
                rows: selected.flatMap((vendor) => vendor.items.map((item) => ({
                    vendor: vendor.name,
                    rfc: vendor.rfc ?? '',
                    folio: item.kind === 'purchase' ? item.folio : 'Gasto',
                    invoice: item.invoice_folio ?? '',
                    method: item.payment_method === 'PUE' ? 'Contado' : item.payment_method === 'PPD' ? 'Crédito' : '',
                    date: (0, ledger_postings_util_1.shortDate)(item.date),
                    due: item.due_date ? (0, ledger_postings_util_1.shortDate)(item.due_date) : '',
                    late: item.days_late || null,
                    bucket: BUCKET_LABELS[item.bucket],
                    currency: item.currency,
                    total: item.total,
                    paid: item.paid,
                    pending: item.pending,
                }))),
            },
        ]);
        return { buffer, filename: `por-pagar-${today}.xlsx` };
    }
    purchases(tenantId, fiscalId) {
        return this.dataSource.query(`SELECT po.*, v.credit_days, ${ledger_source_service_1.VENDOR_COLUMNS},
              DATE_FORMAT(COALESCE(
                (SELECT ${(0, unclosed_shift_alert_1.posCalendarDateSql)('MIN(b.created_at)')} FROM inv_s_batches b WHERE b.purchase_order_batch_id = po.id),
                ${(0, unclosed_shift_alert_1.posCalendarDateSql)('po.created_at')}), '%Y-%m-%d') AS received_on,
              (SELECT SUM(p.amount) FROM inv_s_purchase_order_payments p WHERE p.purchase_order_batch_id = po.id) AS paid,
              r.uuid, r.payment_method, r.folio AS invoice_folio, DATE_FORMAT(r.date, '%Y-%m-%d') AS invoiced_on
       FROM inv_s_purchase_order_batch po
       LEFT JOIN vendors v ON v.id = po.vendor_id
       LEFT JOIN sat_received_invoices r ON r.id = (
         SELECT x.id FROM sat_received_invoices x
         WHERE x.purchase_order_id = po.id AND x.type = 'I' AND x.cancelled_at IS NULL ORDER BY x.date DESC LIMIT 1)
       WHERE po.tenant_id = ? AND po.fiscal_configuration_id = ? AND po.general_status = 'Recibida' AND po.payment_status = 'Pendiente'`, [tenantId, fiscalId]);
    }
    invoices(tenantId, fiscalId) {
        return this.dataSource.query(`SELECT r.uuid, r.folio, r.rfc, r.name, DATE_FORMAT(r.date, '%Y-%m-%d') AS date, r.payment_method, r.currency, r.total,
              NULL AS vendor_id, NULL AS vendor_name, NULL AS credit_days
       FROM sat_received_invoices r
       WHERE r.tenant_id = ? AND r.fiscal_configuration_id = ? AND r.type = 'I' AND r.cancelled_at IS NULL
         AND r.dismissed_at IS NULL AND r.purchase_order_id IS NULL
         AND NOT EXISTS (SELECT 1 FROM vendors v WHERE v.tenant_id = r.tenant_id AND UPPER(TRIM(v.rfc)) = r.rfc)
         AND NOT EXISTS (SELECT 1 FROM gl_entry_documents d WHERE d.source_type = 'received_cfdi' AND d.source_id = r.uuid AND d.active_key = 1)`, [tenantId, fiscalId]);
    }
    async balances(fiscalId) {
        const rows = await this.dataSource.query(`SELECT a.party_id, SUM(l.credit - l.debit) AS balance
       FROM gl_accounts a
       JOIN gl_entry_lines l ON l.account_id = a.id
       JOIN gl_entries e ON e.id = l.entry_id AND e.status <> 'cancelled'
       WHERE a.fiscal_configuration_id = ? AND a.party_type = 'vendor' AND a.type = 'liability'
       GROUP BY a.party_id`, [fiscalId]);
        return new Map(rows.map((row) => [row.party_id, (0, ledger_postings_util_1.round2)(Number(row.balance))]));
    }
};
exports.LedgerPayablesService = LedgerPayablesService;
exports.LedgerPayablesService = LedgerPayablesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_setup_service_1.LedgerSetupService])
], LedgerPayablesService);
const sumOf = (items) => (0, ledger_postings_util_1.round2)(items.filter((item) => item.currency === 'MXN').reduce((sum, item) => sum + item.pending, 0));
//# sourceMappingURL=ledger-payables.service.js.map