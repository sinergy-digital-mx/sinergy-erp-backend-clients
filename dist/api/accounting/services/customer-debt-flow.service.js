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
exports.CustomerDebtFlowService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const customer_debt_ledger_movement_type_enum_1 = require("../../../entities/accounting/customer-debt-ledger-movement-type.enum");
const excel_export_util_1 = require("../../../common/utils/excel-export.util");
const query_debt_flow_dto_1 = require("../dto/query-debt-flow.dto");
const customer_debt_ledger_util_1 = require("../utils/customer-debt-ledger.util");
const pending_sale_debt_util_1 = require("../utils/pending-sale-debt.util");
let CustomerDebtFlowService = class CustomerDebtFlowService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async getReport(tenantId, filters, options = {}) {
        const view = filters.view ?? query_debt_flow_dto_1.DebtFlowView.AGING;
        const { dateFrom, dateTo } = this.resolveDateRange(filters.period ?? query_debt_flow_dto_1.DebtFlowPeriod.MONTH, filters.date_from, filters.date_to);
        const page = options.allRows ? 1 : Math.max(1, filters.page ?? 1);
        const limit = options.allRows ? 100 : Math.min(100, Math.max(1, filters.limit ?? 50));
        const filtersApplied = this.filtersApplied(filters, view, dateFrom, dateTo);
        if (view === query_debt_flow_dto_1.DebtFlowView.LEDGER) {
            const built = await this.buildLedger(tenantId, filters, dateFrom, dateTo);
            const slice = options.allRows
                ? built
                : built.slice((page - 1) * limit, page * limit);
            return {
                filters_applied: filtersApplied,
                aging: [],
                aging_totals: emptyTotals(),
                ledger: slice,
                page,
                limit: options.allRows ? built.length || limit : limit,
                total: built.length,
                total_pages: options.allRows ? (built.length ? 1 : 0) : Math.ceil(built.length / limit),
            };
        }
        const aging = await this.buildAging(tenantId, filters, dateTo);
        const slice = options.allRows ? aging.rows : aging.rows.slice((page - 1) * limit, page * limit);
        return {
            filters_applied: filtersApplied,
            aging: slice,
            aging_totals: aging.totals,
            ledger: [],
            page,
            limit: options.allRows ? aging.rows.length || limit : limit,
            total: aging.rows.length,
            total_pages: options.allRows
                ? aging.rows.length
                    ? 1
                    : 0
                : Math.ceil(aging.rows.length / limit),
        };
    }
    async exportExcel(tenantId, filters) {
        const report = await this.getReport(tenantId, filters, { allRows: true });
        const view = filters.view ?? query_debt_flow_dto_1.DebtFlowView.AGING;
        if (view === query_debt_flow_dto_1.DebtFlowView.LEDGER) {
            return (0, excel_export_util_1.buildStyledExcelBuffer)({
                sheetName: 'Flujo de deuda',
                title: 'Flujo de deuda',
                subtitle: (0, excel_export_util_1.buildExportSubtitle)([
                    report.filters_applied.period_label,
                    'Histórico capturado',
                ]),
                headerColor: 'FF4338CA',
                titleColor: 'FF312E81',
                columns: ledgerColumns(),
                rows: report.ledger.map((row) => ({
                    occurred_at: (0, customer_debt_ledger_util_1.formatDebtDateTime)(row.occurred_at),
                    customer_name: row.customer_name,
                    customer_rfc: row.customer_rfc ?? '',
                    fiscal_razon_social: row.fiscal_razon_social ?? '',
                    title: row.title,
                    folio: row.folio ?? '',
                    description: row.description,
                    payment_method_label: row.payment_method_label ?? '',
                    reference_number: row.reference_number ?? '',
                    due_date: row.due_date ? (0, customer_debt_ledger_util_1.formatDebtDay)(row.due_date) : '',
                    charge_amount: row.charge_amount,
                    payment_amount: row.payment_amount,
                    order_balance_after: row.order_balance_after,
                    currency: row.currency,
                    balance_mxn: row.balance_mxn,
                    balance_usd: row.balance_usd,
                })),
            });
        }
        return (0, excel_export_util_1.buildStyledExcelBuffer)({
            sheetName: 'Antigüedad de saldos',
            title: 'Antigüedad de saldos',
            subtitle: (0, excel_export_util_1.buildExportSubtitle)([
                `Corte ${(0, customer_debt_ledger_util_1.formatDebtDay)(report.filters_applied.date_to.slice(0, 10))}`,
                'Histórico capturado',
            ]),
            headerColor: 'FF4338CA',
            titleColor: 'FF312E81',
            columns: agingColumns(),
            rows: [
                ...report.aging.map((row) => ({
                    customer_name: row.customer_name,
                    customer_rfc: row.customer_rfc ?? '',
                    fiscal_razon_social: row.fiscal_razon_social ?? '',
                    mxn_order_count: row.mxn_order_count,
                    current: row.current,
                    d1_30: row.d1_30,
                    d31_60: row.d31_60,
                    d61_90: row.d61_90,
                    d91_plus: row.d91_plus,
                    total: row.total,
                    usd_order_count: row.usd_order_count,
                    usd_current: row.usd_current,
                    usd_d1_30: row.usd_d1_30,
                    usd_d31_60: row.usd_d31_60,
                    usd_d61_90: row.usd_d61_90,
                    usd_d91_plus: row.usd_d91_plus,
                    usd_total: row.usd_total,
                    credit_days: row.credit_days,
                    credit_limit: row.credit_limit,
                })),
                {
                    customer_name: 'Total',
                    customer_rfc: '',
                    fiscal_razon_social: '',
                    mxn_order_count: report.aging_totals.mxn_order_count,
                    current: report.aging_totals.current,
                    d1_30: report.aging_totals.d1_30,
                    d31_60: report.aging_totals.d31_60,
                    d61_90: report.aging_totals.d61_90,
                    d91_plus: report.aging_totals.d91_plus,
                    total: report.aging_totals.total,
                    usd_order_count: report.aging_totals.usd_order_count,
                    usd_current: report.aging_totals.usd_current,
                    usd_d1_30: report.aging_totals.usd_d1_30,
                    usd_d31_60: report.aging_totals.usd_d31_60,
                    usd_d61_90: report.aging_totals.usd_d61_90,
                    usd_d91_plus: report.aging_totals.usd_d91_plus,
                    usd_total: report.aging_totals.usd_total,
                    credit_days: null,
                    credit_limit: null,
                },
            ],
        });
    }
    getFilename(view = query_debt_flow_dto_1.DebtFlowView.AGING) {
        const day = new Date().toISOString().slice(0, 10);
        return view === query_debt_flow_dto_1.DebtFlowView.LEDGER
            ? `flujo-deuda-${day}.xlsx`
            : `antiguedad-saldos-${day}.xlsx`;
    }
    async buildAging(tenantId, filters, asOf) {
        const openRows = lastDebtOrder(await this.movementsUntil(tenantId, filters, asOf)).filter((row) => Number(row.order_balance_after || 0) > 0.009);
        const grouped = new Map();
        for (const row of openRows) {
            const pending = (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(row.order_balance_after || 0));
            if (pending <= 0)
                continue;
            const bucket = (0, customer_debt_ledger_util_1.debtAgingBucket)(row.due_date ? String(row.due_date).slice(0, 10) : null, asOf);
            const current = grouped.get(row.customer_id) ?? blankAging(row);
            const currency = debtCurrency(row.currency);
            if (currency === 'USD') {
                addUsdBucket(current, bucket, pending);
                current.usd_order_count += 1;
                current.usd_total = (0, customer_debt_ledger_util_1.roundDebtMoney)(current.usd_total + pending);
            }
            else {
                addBucket(current, bucket, pending);
                current.mxn_order_count += 1;
                current.total = (0, customer_debt_ledger_util_1.roundDebtMoney)(current.total + pending);
            }
            current.open_order_count += 1;
            current.fiscal_razon_social = keepRazon(current.fiscal_razon_social, row.fiscal_razon_social);
            grouped.set(row.customer_id, current);
        }
        const rows = Array.from(grouped.values()).sort((a, b) => b.open_order_count - a.open_order_count ||
            b.total - a.total ||
            b.usd_total - a.usd_total ||
            a.customer_name.localeCompare(b.customer_name, 'es'));
        await this.attachCredit(tenantId, filters.fiscal_configuration_id, rows);
        return { rows, totals: sumAging(rows) };
    }
    async buildLedger(tenantId, filters, dateFrom, dateTo) {
        const history = await this.movementsUntil(tenantId, filters, dateTo);
        const fromKey = this.formatSqlDateTime(dateFrom);
        const openingOrders = lastDebtOrder(history.filter((row) => String(row.occurred_key) < fromKey)).filter((row) => Number(row.order_balance_after || 0) > 0.009);
        const movements = history.filter((row) => String(row.occurred_key) >= fromKey);
        const rows = [];
        for (const order of openingOrders) {
            const pending = (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(order.order_balance_after || 0));
            if (pending <= 0)
                continue;
            rows.push(this.toOpeningRow(order, dateFrom, pending));
        }
        for (const movement of movements) {
            rows.push(this.toMovementRow(movement));
        }
        rows.sort((a, b) => {
            const name = a.customer_name.localeCompare(b.customer_name, 'es');
            if (name !== 0)
                return name;
            if (a.is_opening !== b.is_opening)
                return a.is_opening ? -1 : 1;
            const time = new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime();
            if (time !== 0)
                return time;
            return (a.folio ?? '').localeCompare(b.folio ?? '');
        });
        applyCurrencyBalances(rows);
        return rows;
    }
    toOpeningRow(order, dateFrom, pending) {
        const due = order.due_date ? String(order.due_date).slice(0, 10) : null;
        return {
            id: `opening:${order.sales_order_id}`,
            occurred_at: dateFrom.toISOString(),
            movement_type: 'opening',
            title: 'Saldo inicial',
            description: (0, customer_debt_ledger_util_1.debtMovementDescription)({
                movementType: 'opening',
                folio: order.folio,
                dueDate: due,
            }),
            customer_id: Number(order.customer_id),
            customer_name: order.customer_name,
            customer_rfc: order.customer_rfc,
            fiscal_razon_social: order.fiscal_razon_social,
            sales_order_id: order.sales_order_id,
            folio: order.folio,
            payment_method: null,
            payment_method_label: null,
            reference_number: null,
            charge_amount: null,
            payment_amount: null,
            order_balance_after: pending,
            balance_after: null,
            currency: debtCurrency(order.currency),
            balance_mxn: null,
            balance_usd: null,
            due_date: due,
            is_opening: true,
        };
    }
    toMovementRow(row) {
        const delta = (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(row.amount_delta || 0));
        const type = row.movement_type;
        const isCharge = type === customer_debt_ledger_movement_type_enum_1.CustomerDebtLedgerMovementType.CHARGE ||
            type === customer_debt_ledger_movement_type_enum_1.CustomerDebtLedgerMovementType.PAYMENT_REVERSAL ||
            type === customer_debt_ledger_movement_type_enum_1.CustomerDebtLedgerMovementType.CREDIT_NOTE_REVERSAL;
        const due = row.due_date ? String(row.due_date).slice(0, 10) : null;
        return {
            id: row.id,
            occurred_at: toIso(row.occurred_at),
            movement_type: type,
            title: (0, customer_debt_ledger_util_1.debtMovementLabel)(type),
            description: (0, customer_debt_ledger_util_1.debtMovementDescription)({
                movementType: type,
                folio: row.folio,
                dueDate: due,
                paymentMethod: row.payment_method,
                referenceNumber: row.reference_number,
            }),
            customer_id: Number(row.customer_id),
            customer_name: row.customer_name,
            customer_rfc: row.customer_rfc,
            fiscal_razon_social: row.fiscal_razon_social,
            sales_order_id: row.sales_order_id,
            folio: row.folio,
            payment_method: row.payment_method,
            payment_method_label: (0, customer_debt_ledger_util_1.debtPaymentMethodLabel)(row.payment_method),
            reference_number: row.reference_number,
            charge_amount: isCharge ? (0, customer_debt_ledger_util_1.roundDebtMoney)(Math.abs(delta)) : null,
            payment_amount: isCharge ? null : (0, customer_debt_ledger_util_1.roundDebtMoney)(Math.abs(delta)),
            order_balance_after: (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(row.order_balance_after || 0)),
            balance_after: (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(row.balance_after || 0)),
            currency: debtCurrency(row.currency),
            balance_mxn: null,
            balance_usd: null,
            due_date: due,
            is_opening: false,
        };
    }
    async movementsUntil(tenantId, filters, asOf) {
        const asOfKey = this.formatSqlDateTime(asOf);
        const [credit, pendingSales] = await Promise.all([
            this.loadMovements(tenantId, this.baseWhere(tenantId, filters, ['so.is_credit = 1', 'l.occurred_at <= ?'], [asOfKey])),
            this.pendingSaleMovements(tenantId, filters),
        ]);
        return [
            ...[...groupByOrder((0, customer_debt_ledger_util_1.stripAdvanceFromDebtMovements)(credit)).values()].flatMap(chargeFirst),
            ...pendingSales.filter((row) => row.occurred_key <= asOfKey),
        ];
    }
    async pendingSaleMovements(tenantId, filters) {
        const customerClause = filters.customer_id ? 'AND so.customer_id = ?' : '';
        const orders = await this.dataSource.query(`
      SELECT
        so.id, so.folio, so.total, so.payment_status, so.general_status, so.created_at,
        DATE_FORMAT(so.created_at, '%Y-%m-%d %H:%i:%s') AS created_key,
        COALESCE(NULLIF(so.currency, ''), 'MXN') AS currency,
        so.customer_id, c.name, c.lastname, c.company_name, c.fiscal_razon_social, c.fiscal_rfc,
        fc.razon_social AS company_razon_social,
        cc.credit_days,
        (SELECT MAX(q.advance_requested_total) FROM inv_s_quotations q
          WHERE q.tenant_id = so.tenant_id AND q.converted_to_sales_order_id = so.id
        ) AS advance_requested,
        (SELECT SUM(p.amount) FROM inv_s_sales_order_payments p
          WHERE p.tenant_id = so.tenant_id AND p.sales_order_id = so.id AND p.source = 'advance'
        ) AS advance_paid,
        ${invoicedTotalSql('advance')} AS advance_invoiced,
        ${invoicedTotalSql('credit_note')} AS credit_notes
      FROM inv_s_sales_orders so
      INNER JOIN customers c ON c.id = so.customer_id
      INNER JOIN customer_credits cc
        ON cc.tenant_id = so.tenant_id
       AND cc.customer_id = so.customer_id
       AND cc.fiscal_configuration_id = so.fiscal_configuration_id
       AND cc.credit_enabled = 1
      LEFT JOIN fiscal_configurations fc ON fc.id = so.fiscal_configuration_id
      WHERE so.tenant_id = ?
        AND so.fiscal_configuration_id = ?
        AND so.is_credit = 0
        AND so.general_status <> 'En cola'
        AND (
          so.payment_status = 'Pendiente'
          OR EXISTS (
            SELECT 1 FROM acc_customer_debt_ledger l
            WHERE l.tenant_id = so.tenant_id AND l.sales_order_id = so.id
          )
        )
        ${customerClause}
      ORDER BY so.created_at ASC, so.id ASC
      `, [
            tenantId,
            filters.fiscal_configuration_id,
            ...(filters.customer_id ? [filters.customer_id] : []),
        ]);
        const eligible = orders.filter((order) => !(0, customer_debt_ledger_util_1.isWalkInDebtCustomer)(order));
        if (!eligible.length)
            return [];
        const ids = eligible.map((order) => order.id);
        const marks = ids.map(() => '?').join(',');
        const [ledger, payments] = await Promise.all([
            this.loadMovements(tenantId, {
                where: `l.tenant_id = ? AND l.sales_order_id IN (${marks})`,
                params: [tenantId, ...ids],
            }),
            this.dataSource.query(`
        SELECT id, sales_order_id, amount, payment_method, reference_number, source, created_at,
               DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS created_key
        FROM inv_s_sales_order_payments
        WHERE tenant_id = ? AND sales_order_id IN (${marks})
          AND COALESCE(source, '') <> 'advance'
          AND COALESCE(payment_method, '') <> 'credit'
        ORDER BY created_at ASC, id ASC
        `, [tenantId, ...ids]),
        ]);
        const ledgerByOrder = groupByOrder((0, customer_debt_ledger_util_1.stripAdvanceFromDebtMovements)(ledger));
        const paymentsByOrder = groupByOrder(payments);
        const term = filters.search?.trim().toLowerCase();
        return eligible.flatMap((order) => {
            const orderPayments = paymentsByOrder.get(order.id) ?? [];
            const paid = orderPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
            const history = ledgerByOrder.get(order.id) ??
                orderPayments.map((payment) => toPendingSalePayment(order, payment));
            const rows = chargeFirst((0, pending_sale_debt_util_1.reconcilePendingSale)(order, history, paid, () => toPendingSaleCharge(order)));
            if (!term)
                return rows;
            const matches = rows.some((row) => [row.customer_name, row.customer_rfc, row.folio].some((value) => value?.toLowerCase().includes(term)));
            return matches ? rows : [];
        });
    }
    async loadMovements(tenantId, { where, params }) {
        return this.dataSource.query(`
      SELECT
        l.id, l.customer_id, l.customer_name, l.customer_rfc, l.fiscal_razon_social,
        l.sales_order_id, l.folio, l.movement_type, l.amount_delta, l.balance_after,
        l.order_balance_after, l.occurred_at, l.due_date, l.payment_method, l.reference_number,
        l.source,
        DATE_FORMAT(l.occurred_at, '%Y-%m-%d %H:%i:%s') AS occurred_key,
        COALESCE(NULLIF(so.currency, ''), 'MXN') AS currency,
        so.total AS order_total,
        pay.source AS payment_source,
        COALESCE(adv_q.advance_requested, 0) AS advance_requested,
        COALESCE(adv_p.advance_paid, 0) AS advance_paid,
        COALESCE(adv_i.advance_invoiced, 0) AS advance_invoiced
      FROM acc_customer_debt_ledger l
      INNER JOIN inv_s_sales_orders so
        ON so.id = l.sales_order_id
       AND so.tenant_id = l.tenant_id
      LEFT JOIN inv_s_sales_order_payments pay
        ON pay.id = l.sales_order_payment_id
       AND pay.tenant_id = l.tenant_id
      LEFT JOIN (
        SELECT converted_to_sales_order_id AS sales_order_id,
               MAX(advance_requested_total) AS advance_requested
        FROM inv_s_quotations
        WHERE tenant_id = ?
          AND converted_to_sales_order_id IS NOT NULL
        GROUP BY converted_to_sales_order_id
      ) adv_q ON adv_q.sales_order_id = so.id
      LEFT JOIN (
        SELECT sales_order_id, SUM(amount) AS advance_paid
        FROM inv_s_sales_order_payments
        WHERE tenant_id = ? AND source = 'advance'
        GROUP BY sales_order_id
      ) adv_p ON adv_p.sales_order_id = so.id
      LEFT JOIN (
        SELECT source_id AS sales_order_id, SUM(total) AS advance_invoiced
        FROM electronic_invoices
        WHERE tenant_id = ?
          AND invoice_role = 'advance'
          AND (sat_status IS NULL OR sat_status <> 'Cancelado')
          AND (
            sat_status = 'Vigente'
            OR stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
          )
        GROUP BY source_id
      ) adv_i ON adv_i.sales_order_id = so.id
      WHERE ${where}
      ORDER BY (l.movement_type = 'charge') DESC, l.occurred_at ASC, l.created_at ASC, l.id ASC
      `, [tenantId, tenantId, tenantId, ...params]);
    }
    baseWhere(tenantId, filters, extra, extraParams = []) {
        const clauses = ['l.tenant_id = ?', 'l.fiscal_configuration_id = ?', ...extra];
        const params = [tenantId, filters.fiscal_configuration_id, ...extraParams];
        if (filters.customer_id) {
            clauses.push('l.customer_id = ?');
            params.push(filters.customer_id);
        }
        const search = filters.search?.trim();
        if (search) {
            clauses.push('(l.customer_name LIKE ? OR l.customer_rfc LIKE ? OR l.folio LIKE ?)');
            const like = `%${search}%`;
            params.push(like, like, like);
        }
        return { where: clauses.join(' AND '), params };
    }
    async attachCredit(tenantId, fiscalConfigurationId, rows) {
        if (!rows.length)
            return;
        const ids = rows.map((row) => row.customer_id);
        const credits = await this.dataSource.query(`
      SELECT customer_id, credit_days, credit_amount, credit_enabled
      FROM customer_credits
      WHERE tenant_id = ?
        AND fiscal_configuration_id = ?
        AND customer_id IN (${ids.map(() => '?').join(',')})
      `, [tenantId, fiscalConfigurationId, ...ids]);
        const byCustomer = new Map();
        for (const credit of credits) {
            byCustomer.set(Number(credit.customer_id), credit);
        }
        for (const row of rows) {
            const credit = byCustomer.get(row.customer_id);
            if (!credit || !Number(credit.credit_enabled))
                continue;
            row.credit_days = credit.credit_days != null ? Number(credit.credit_days) : null;
            row.credit_limit =
                credit.credit_amount != null ? (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(credit.credit_amount)) : null;
        }
    }
    filtersApplied(filters, view, dateFrom, dateTo) {
        const fromLabel = (0, customer_debt_ledger_util_1.formatDebtDay)(this.formatSqlDate(dateFrom));
        const toLabel = (0, customer_debt_ledger_util_1.formatDebtDay)(this.formatSqlDate(dateTo));
        return {
            fiscal_configuration_id: filters.fiscal_configuration_id,
            customer_id: filters.customer_id ?? null,
            search: filters.search?.trim() || null,
            view,
            period: filters.period ?? query_debt_flow_dto_1.DebtFlowPeriod.MONTH,
            date_from: dateFrom.toISOString(),
            date_to: dateTo.toISOString(),
            period_label: view === query_debt_flow_dto_1.DebtFlowView.AGING ? `Al ${toLabel}` : `${fromLabel} – ${toLabel}`,
        };
    }
    resolveDateRange(period, dateFrom, dateTo) {
        const now = new Date();
        switch (period) {
            case query_debt_flow_dto_1.DebtFlowPeriod.TODAY:
                return { dateFrom: startOfDay(now), dateTo: endOfDay(now) };
            case query_debt_flow_dto_1.DebtFlowPeriod.WEEK: {
                const start = new Date(now);
                const day = start.getDay();
                start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
                return { dateFrom: startOfDay(start), dateTo: endOfDay(now) };
            }
            case query_debt_flow_dto_1.DebtFlowPeriod.YEAR:
                return {
                    dateFrom: startOfDay(new Date(now.getFullYear(), 0, 1)),
                    dateTo: endOfDay(now),
                };
            case query_debt_flow_dto_1.DebtFlowPeriod.RANGE: {
                if (!dateFrom || !dateTo) {
                    throw new common_1.BadRequestException('El rango requiere fecha inicial y final');
                }
                const from = parseLocalDay(dateFrom, false);
                const to = parseLocalDay(dateTo, true);
                if (!from || !to || from > to) {
                    throw new common_1.BadRequestException('El rango de fechas no es válido');
                }
                return { dateFrom: from, dateTo: to };
            }
            case query_debt_flow_dto_1.DebtFlowPeriod.MONTH:
            default:
                return {
                    dateFrom: startOfDay(new Date(now.getFullYear(), now.getMonth(), 1)),
                    dateTo: endOfDay(now),
                };
        }
    }
    formatSqlDateTime(value) {
        const pad = (n) => String(n).padStart(2, '0');
        return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;
    }
    formatSqlDate(value) {
        const pad = (n) => String(n).padStart(2, '0');
        return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
    }
};
exports.CustomerDebtFlowService = CustomerDebtFlowService;
exports.CustomerDebtFlowService = CustomerDebtFlowService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], CustomerDebtFlowService);
function startOfDay(value) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 0, 0, 0, 0);
}
function endOfDay(value) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 23, 59, 59, 999);
}
function parseLocalDay(value, end) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
    if (!match)
        return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const parsed = end
        ? new Date(year, month, day, 23, 59, 59, 999)
        : new Date(year, month, day, 0, 0, 0, 0);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}
function lastDebtOrder(rows) {
    const latest = new Map();
    for (const row of rows)
        latest.set(row.sales_order_id, row);
    return [...latest.values()];
}
function groupByOrder(rows) {
    const groups = new Map();
    for (const row of rows) {
        const list = groups.get(row.sales_order_id);
        if (list)
            list.push(row);
        else
            groups.set(row.sales_order_id, [row]);
    }
    return groups;
}
function chargeFirst(rows) {
    const [charge, next] = rows;
    if (!charge || !next || charge.occurred_key <= next.occurred_key)
        return rows;
    return [
        { ...charge, occurred_at: next.occurred_at, occurred_key: next.occurred_key },
        ...rows.slice(1),
    ];
}
function invoicedTotalSql(role) {
    return `(SELECT SUM(ei.total) FROM electronic_invoices ei
          WHERE ei.tenant_id = so.tenant_id
            AND ei.source_id = so.id
            AND ei.invoice_role = '${role}'
            AND (ei.sat_status IS NULL OR ei.sat_status <> 'Cancelado')
            AND (
              ei.sat_status = 'Vigente'
              OR ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
            )
        )`;
}
function toPendingSaleCharge(order) {
    return {
        id: `pending:${order.id}`,
        customer_id: order.customer_id,
        customer_name: (0, customer_debt_ledger_util_1.customerDebtDisplayName)(order),
        customer_rfc: order.fiscal_rfc?.trim() || null,
        fiscal_razon_social: order.company_razon_social,
        sales_order_id: order.id,
        folio: order.folio,
        movement_type: customer_debt_ledger_movement_type_enum_1.CustomerDebtLedgerMovementType.CHARGE,
        amount_delta: 0,
        balance_after: 0,
        order_balance_after: 0,
        occurred_at: order.created_at,
        due_date: (0, customer_debt_ledger_util_1.debtDueDate)(new Date(order.created_at), Number(order.credit_days ?? 0)),
        payment_method: null,
        reference_number: null,
        source: 'pending_sale',
        occurred_key: order.created_key,
        currency: order.currency,
        order_total: order.total,
        payment_source: null,
        advance_requested: order.advance_requested ?? null,
        advance_paid: order.advance_paid ?? null,
        advance_invoiced: order.advance_invoiced ?? null,
    };
}
function toPendingSalePayment(order, payment) {
    return {
        ...toPendingSaleCharge(order),
        id: payment.id,
        movement_type: customer_debt_ledger_movement_type_enum_1.CustomerDebtLedgerMovementType.PAYMENT,
        amount_delta: -(0, customer_debt_ledger_util_1.roundDebtMoney)(Number(payment.amount || 0)),
        occurred_at: payment.created_at,
        payment_method: payment.payment_method,
        reference_number: payment.reference_number,
        source: payment.source,
        occurred_key: payment.created_key,
        payment_source: payment.source,
    };
}
function toIso(value) {
    if (value instanceof Date)
        return value.toISOString();
    const normalized = value.includes('T') ? value : value.replace(' ', 'T');
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
}
function blankAging(row) {
    return {
        customer_id: Number(row.customer_id),
        customer_name: row.customer_name,
        customer_rfc: row.customer_rfc,
        fiscal_razon_social: row.fiscal_razon_social,
        open_order_count: 0,
        mxn_order_count: 0,
        usd_order_count: 0,
        current: 0,
        d1_30: 0,
        d31_60: 0,
        d61_90: 0,
        d91_plus: 0,
        total: 0,
        usd_current: 0,
        usd_d1_30: 0,
        usd_d31_60: 0,
        usd_d61_90: 0,
        usd_d91_plus: 0,
        usd_total: 0,
        credit_days: null,
        credit_limit: null,
    };
}
const USD_BUCKET = {
    current: 'usd_current',
    d1_30: 'usd_d1_30',
    d31_60: 'usd_d31_60',
    d61_90: 'usd_d61_90',
    d91_plus: 'usd_d91_plus',
};
function debtCurrency(value) {
    return String(value ?? '').trim().toUpperCase() === 'USD' ? 'USD' : 'MXN';
}
function addUsdBucket(row, bucket, amount) {
    const key = USD_BUCKET[bucket];
    row[key] = (0, customer_debt_ledger_util_1.roundDebtMoney)(row[key] + amount);
}
function applyCurrencyBalances(rows) {
    let customerId = null;
    let mxn = 0;
    let usd = 0;
    for (const row of rows) {
        if (row.customer_id !== customerId) {
            customerId = row.customer_id;
            mxn = 0;
            usd = 0;
        }
        const delta = row.is_opening
            ? (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(row.order_balance_after || 0))
            : (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(row.charge_amount || 0) - Number(row.payment_amount || 0));
        if (row.currency === 'USD')
            usd = (0, customer_debt_ledger_util_1.roundDebtMoney)(usd + delta);
        else
            mxn = (0, customer_debt_ledger_util_1.roundDebtMoney)(mxn + delta);
        row.balance_mxn = mxn;
        row.balance_usd = usd;
    }
}
function addBucket(row, bucket, amount) {
    row[bucket] = (0, customer_debt_ledger_util_1.roundDebtMoney)(row[bucket] + amount);
}
function keepRazon(current, next) {
    const name = next?.trim() || null;
    if (!current)
        return name;
    return current;
}
function emptyTotals() {
    return {
        customer_count: 0,
        open_order_count: 0,
        mxn_order_count: 0,
        usd_order_count: 0,
        current: 0,
        d1_30: 0,
        d31_60: 0,
        d61_90: 0,
        d91_plus: 0,
        total: 0,
        usd_current: 0,
        usd_d1_30: 0,
        usd_d31_60: 0,
        usd_d61_90: 0,
        usd_d91_plus: 0,
        usd_total: 0,
    };
}
function sumAging(rows) {
    const totals = emptyTotals();
    totals.customer_count = rows.length;
    for (const row of rows) {
        totals.open_order_count += row.open_order_count;
        totals.mxn_order_count += row.mxn_order_count;
        totals.usd_order_count += row.usd_order_count;
        totals.current = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.current + row.current);
        totals.d1_30 = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.d1_30 + row.d1_30);
        totals.d31_60 = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.d31_60 + row.d31_60);
        totals.d61_90 = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.d61_90 + row.d61_90);
        totals.d91_plus = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.d91_plus + row.d91_plus);
        totals.total = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.total + row.total);
        totals.usd_current = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.usd_current + row.usd_current);
        totals.usd_d1_30 = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.usd_d1_30 + row.usd_d1_30);
        totals.usd_d31_60 = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.usd_d31_60 + row.usd_d31_60);
        totals.usd_d61_90 = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.usd_d61_90 + row.usd_d61_90);
        totals.usd_d91_plus = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.usd_d91_plus + row.usd_d91_plus);
        totals.usd_total = (0, customer_debt_ledger_util_1.roundDebtMoney)(totals.usd_total + row.usd_total);
    }
    return totals;
}
function agingColumns() {
    return [
        { header: 'Cliente', key: 'customer_name', width: 36 },
        { header: 'RFC', key: 'customer_rfc', width: 16 },
        { header: 'Razón social', key: 'fiscal_razon_social', width: 28 },
        { header: 'Órdenes MXN', key: 'mxn_order_count', width: 14, type: 'integer' },
        { header: 'Por vencer MXN', key: 'current', width: 16, type: 'currency' },
        { header: '1-30 MXN', key: 'd1_30', width: 14, type: 'currency' },
        { header: '31-60 MXN', key: 'd31_60', width: 14, type: 'currency' },
        { header: '61-90 MXN', key: 'd61_90', width: 14, type: 'currency' },
        { header: '+90 MXN', key: 'd91_plus', width: 14, type: 'currency' },
        { header: 'Debe MXN', key: 'total', width: 16, type: 'currency' },
        { header: 'Órdenes USD', key: 'usd_order_count', width: 14, type: 'integer' },
        { header: 'Por vencer USD', key: 'usd_current', width: 16, type: 'currency' },
        { header: '1-30 USD', key: 'usd_d1_30', width: 14, type: 'currency' },
        { header: '31-60 USD', key: 'usd_d31_60', width: 14, type: 'currency' },
        { header: '61-90 USD', key: 'usd_d61_90', width: 14, type: 'currency' },
        { header: '+90 USD', key: 'usd_d91_plus', width: 14, type: 'currency' },
        { header: 'Debe USD', key: 'usd_total', width: 16, type: 'currency' },
        { header: 'Días de crédito', key: 'credit_days', width: 16, type: 'integer' },
        { header: 'Límite', key: 'credit_limit', width: 16, type: 'currency' },
    ];
}
function ledgerColumns() {
    return [
        { header: 'Fecha', key: 'occurred_at', width: 20 },
        { header: 'Cliente', key: 'customer_name', width: 32 },
        { header: 'RFC', key: 'customer_rfc', width: 16 },
        { header: 'Razón social', key: 'fiscal_razon_social', width: 28 },
        { header: 'Movimiento', key: 'title', width: 18 },
        { header: 'OV', key: 'folio', width: 16 },
        { header: 'Detalle', key: 'description', width: 42 },
        { header: 'Método', key: 'payment_method_label', width: 16 },
        { header: 'Referencia', key: 'reference_number', width: 18 },
        { header: 'Vence', key: 'due_date', width: 14 },
        { header: 'Cargo', key: 'charge_amount', width: 14, type: 'currency' },
        { header: 'Abono', key: 'payment_amount', width: 14, type: 'currency' },
        { header: 'Moneda', key: 'currency', width: 10 },
        { header: 'Saldo OV', key: 'order_balance_after', width: 14, type: 'currency' },
        { header: 'Saldo MXN', key: 'balance_mxn', width: 16, type: 'currency' },
        { header: 'Saldo USD', key: 'balance_usd', width: 16, type: 'currency' },
    ];
}
//# sourceMappingURL=customer-debt-flow.service.js.map