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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var PosCreditPaymentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PosCreditPaymentService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const uuid_1 = require("uuid");
const billing_branch_entity_1 = require("../../../entities/billing/billing-branch.entity");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const electronic_invoice_entity_1 = require("../../../entities/electronic-invoicing/electronic-invoice.entity");
const company_folio_util_1 = require("../../billing/utils/company-folio.util");
const pos_credit_payment_entity_1 = require("../../../entities/pos/pos-credit-payment.entity");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
const pos_shift_abono_entity_1 = require("../../../entities/pos/pos-shift-abono.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const sales_order_payment_entity_1 = require("../../../entities/sales-orders/sales-order-payment.entity");
const user_entity_1 = require("../../../entities/users/user.entity");
const payment_cfdi_util_1 = require("../../electronic-invoicing/utils/payment-cfdi.util");
const exchange_rate_service_1 = require("../../exchange-rate/exchange-rate.service");
const tenant_submodule_util_1 = require("../../rbac/utils/tenant-submodule.util");
const payment_complement_service_1 = require("../../sales-orders/services/payment-complement.service");
const sales_order_pos_receipt_service_1 = require("../../sales-orders/services/sales-order-pos-receipt.service");
const sales_order_service_1 = require("../../sales-orders/services/sales-order.service");
const grouped_invoice_util_1 = require("../../electronic-invoicing/utils/grouped-invoice.util");
const credit_note_util_1 = require("../../sales-orders/utils/credit-note.util");
const pos_sale_collection_mapper_1 = require("../mappers/pos-sale-collection.mapper");
const pos_shifts_service_1 = require("../pos-shifts.service");
const credit_payment_util_1 = require("../utils/credit-payment.util");
const cash_drawer_1 = require("../utils/cash-drawer");
const unclosed_shift_alert_1 = require("../utils/unclosed-shift-alert");
const METHOD_LABELS = {
    cash: 'Efectivo',
    card: 'Tarjeta',
    transfer: 'Transferencia',
    check: 'Cheque',
};
const CUSTOMER_NAME_SQL = `COALESCE(NULLIF(c.company_name, ''), NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''), 'Sin nombre')`;
const OPEN_CREDIT_SQL = `
  FROM inv_s_sales_orders so
  JOIN customers c ON c.id = so.customer_id
  LEFT JOIN (SELECT sales_order_id, SUM(amount) AS paid FROM inv_s_sales_order_payments
              WHERE tenant_id = ? GROUP BY sales_order_id) p ON p.sales_order_id = so.id
 WHERE so.tenant_id = ? AND so.fiscal_configuration_id = ? AND so.is_credit = 1
   AND so.general_status <> 'Cancelada' AND so.payment_status <> 'Pagado'
   AND so.total - COALESCE(p.paid, 0) > 0.009`;
let PosCreditPaymentService = PosCreditPaymentService_1 = class PosCreditPaymentService {
    dataSource;
    creditPaymentRepo;
    abonoRepo;
    posShifts;
    salesOrders;
    receipts;
    complements;
    exchangeRates;
    logger = new common_1.Logger(PosCreditPaymentService_1.name);
    constructor(dataSource, creditPaymentRepo, abonoRepo, posShifts, salesOrders, receipts, complements, exchangeRates) {
        this.dataSource = dataSource;
        this.creditPaymentRepo = creditPaymentRepo;
        this.abonoRepo = abonoRepo;
        this.posShifts = posShifts;
        this.salesOrders = salesOrders;
        this.receipts = receipts;
        this.complements = complements;
        this.exchangeRates = exchangeRates;
    }
    async listCustomers(tenantId, userId, branchId, search) {
        const { branch } = await this.context(tenantId, userId, branchId);
        const fiscalId = branch.fiscal_configuration_id;
        const adjustments = await this.usdDebtAdjustments(tenantId, fiscalId);
        const term = search?.trim().slice(0, 80);
        const params = [tenantId, tenantId, fiscalId];
        let filter = '';
        if (term) {
            const like = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
            filter = ` AND (${CUSTOMER_NAME_SQL} LIKE ? OR CONCAT_WS(' ', c.name, c.lastname) LIKE ? OR c.fiscal_rfc LIKE ?
        OR EXISTS (SELECT 1 FROM inv_s_sales_orders f WHERE f.tenant_id = so.tenant_id
          AND f.customer_id = so.customer_id AND f.fiscal_configuration_id = so.fiscal_configuration_id
          AND f.is_credit = 1 AND f.folio LIKE ?))`;
            params.push(like, like, like, like);
        }
        const rows = await this.dataSource.query(`SELECT c.id AS customer_id, ${CUSTOMER_NAME_SQL} AS customer_name, c.fiscal_rfc AS rfc, COUNT(*) AS orders_count,
              SUM(so.total - COALESCE(p.paid, 0)) AS pending_mxn, MIN(so.created_at) AS oldest_at
         ${OPEN_CREDIT_SQL}${filter}
        GROUP BY c.id, customer_name, c.fiscal_rfc ORDER BY pending_mxn DESC LIMIT 60`, params);
        const customers = rows.map((row) => ({
            customer_id: Number(row.customer_id),
            customer_name: String(row.customer_name),
            rfc: row.rfc || null,
            orders_count: Number(row.orders_count),
            pending_mxn: (0, cash_drawer_1.roundPosMoney)(Number(row.pending_mxn) + (adjustments.get(Number(row.customer_id)) ?? 0)),
            oldest_at: row.oldest_at,
        }));
        return customers.sort((a, b) => b.pending_mxn - a.pending_mxn);
    }
    async listOrders(tenantId, userId, customerId, branchId) {
        const { branch } = await this.context(tenantId, userId, branchId);
        const [dailyRate, creditRows] = await Promise.all([
            this.dailyRate(tenantId),
            this.dataSource.query(`SELECT credit_enabled, credit_amount, credit_currency, credit_days FROM customer_credits
          WHERE tenant_id = ? AND customer_id = ? AND fiscal_configuration_id = ? LIMIT 1`, [tenantId, customerId, branch.fiscal_configuration_id]),
        ]);
        const creditDays = creditRows[0]?.credit_days ?? null;
        const today = (0, unclosed_shift_alert_1.getTodayDateString)();
        const rows = await this.dataSource.query(`SELECT so.id, so.folio, so.created_at, so.total, so.currency, so.exchange_rate, COALESCE(p.paid, 0) AS paid,
              (SELECT DATE_FORMAT(MAX(l.due_date), '%Y-%m-%d') FROM acc_customer_debt_ledger l
                WHERE l.tenant_id = so.tenant_id AND l.sales_order_id = so.id AND l.movement_type = 'charge') AS due_date,
              (SELECT CONCAT_WS(' ', b.code, b.city) FROM billing_branches b WHERE b.id = so.billing_branch_id) AS branch_name
         ${OPEN_CREDIT_SQL} AND so.customer_id = ?
        ORDER BY so.created_at ASC, so.folio ASC LIMIT 300`, [tenantId, tenantId, branch.fiscal_configuration_id, customerId]);
        const invoices = await this.invoicesByOrder(tenantId, rows.map((row) => String(row.id)));
        const orders = rows
            .map((row) => {
            const own = invoices.get(String(row.id)) ?? [];
            const total = (0, cash_drawer_1.roundPosMoney)(Number(row.total));
            const balance = this.salesOrders.buildPaymentSummary({ total, currency: row.currency }, [{ amount: Number(row.paid) }], (0, credit_note_util_1.sumVigenteCommercialCreditNotes)(own)).amount_pending;
            const usdDebt = (0, credit_payment_util_1.usdDebtRates)(own, row, dailyRate);
            const pending = usdDebt && balance > 0.009 ? (0, credit_payment_util_1.pendingToday)(balance, usdDebt) : balance;
            const rate = usdDebt?.today ?? (0, credit_payment_util_1.orderPaymentRate)(row, dailyRate);
            const dueDate = row.due_date ?? (0, credit_payment_util_1.creditDueDate)(row.created_at, creditDays);
            const income = own.find((invoice) => invoice.tipo_comprobante === 'I' && invoice.invoice_role !== 'advance' && (0, credit_note_util_1.isInvoiceVigente)(invoice));
            return {
                id: String(row.id),
                folio: String(row.folio),
                created_at: row.created_at,
                branch_name: row.branch_name ?? null,
                document_currency: row.currency === 'USD' ? 'USD' : 'MXN',
                due_date: dueDate,
                overdue: !!dueDate && dueDate < today,
                total_mxn: total,
                paid_mxn: (0, cash_drawer_1.roundPosMoney)(total - balance),
                pending_mxn: pending,
                exchange_rate: rate,
                pending_usd: usdDebt ? (0, credit_payment_util_1.pendingInUsd)(balance, usdDebt.invoice) : rate ? (0, credit_payment_util_1.pendingInUsd)(pending, rate) : null,
                usd_debt: !!usdDebt,
                invoice: income
                    ? { folio: [income.series, income.folio].filter(Boolean).join(' '), needs_complement: Number(income.is_ppd) === 1 }
                    : null,
            };
        })
            .filter((order) => order.pending_mxn > 0.009);
        const used = (0, cash_drawer_1.roundPosMoney)(orders.reduce((sum, order) => sum + order.pending_mxn, 0));
        const overdue = (0, cash_drawer_1.roundPosMoney)(orders.reduce((sum, order) => sum + (order.overdue ? order.pending_mxn : 0), 0));
        return { orders, usd_exchange_rate: dailyRate, credit: (0, credit_payment_util_1.creditSummary)(creditRows[0], used, overdue, dailyRate) };
    }
    async orderDetail(tenantId, userId, orderId, branchId) {
        const { branch } = await this.context(tenantId, userId, branchId);
        const [order] = await this.dataSource.query(`SELECT so.id, so.folio, so.notes, TRIM(CONCAT_WS(' ', u.first_name, u.last_name)) AS seller_name
         FROM inv_s_sales_orders so LEFT JOIN users u ON u.id = COALESCE(so.seller_user_id, so.created_by)
        WHERE so.id = ? AND so.tenant_id = ? AND so.fiscal_configuration_id = ? AND so.is_credit = 1`, [orderId, tenantId, branch.fiscal_configuration_id]);
        if (!order)
            throw new common_1.NotFoundException('Orden a crédito no encontrada');
        const [lines, payments] = await Promise.all([
            this.dataSource.query(`SELECT d.id, COALESCE(NULLIF(d.custom_description, ''), p.name) AS name, d.quantity, uc.name AS uom,
                d.quantity * (d.unit_price - d.discount_unit + d.iva_unit + d.ieps_unit) AS total
           FROM inv_s_sales_order_details d
           LEFT JOIN products p ON p.id = d.product_id
           LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
           LEFT JOIN uom_catalog uc ON uc.id = pu.uom_catalog_id
          WHERE d.sales_order_id = ? ORDER BY d.created_at, d.id`, [orderId]),
            this.dataSource.query(`SELECT id, amount, DATE_FORMAT(payment_date, '%Y-%m-%d') AS payment_date, payment_method, reference_number
           FROM inv_s_sales_order_payments WHERE tenant_id = ? AND sales_order_id = ? ORDER BY payment_date, created_at`, [tenantId, orderId]),
        ]);
        return {
            id: order.id,
            folio: order.folio,
            seller_name: order.seller_name || null,
            notes: order.notes || null,
            lines: lines.map((line) => ({
                id: line.id,
                name: line.name || 'Producto',
                quantity: Number(line.quantity),
                uom: line.uom || null,
                total_mxn: (0, cash_drawer_1.roundPosMoney)(Number(line.total)),
            })),
            payments: payments.map((payment) => ({
                id: payment.id,
                amount_mxn: (0, cash_drawer_1.roundPosMoney)(Number(payment.amount)),
                payment_date: payment.payment_date,
                method_label: METHOD_LABELS[payment.payment_method] ?? payment.payment_method ?? '',
                reference: payment.reference_number || null,
            })),
        };
    }
    async register(tenantId, userId, dto) {
        const { branch, collector } = await this.context(tenantId, userId, dto.billing_branch_id, dto.collected_by_user_id);
        const repeated = await this.creditPaymentRepo.findOne({ where: { tenant_id: tenantId, request_id: dto.request_id } });
        if (repeated)
            return this.view(repeated);
        const shift = await this.posShifts.openShiftOfBranch(tenantId, branch.id);
        if (!shift) {
            throw new common_1.BadRequestException('No hay corte abierto. El pago no se registró.');
        }
        const reference = dto.reference_number?.trim() || null;
        const method = dto.payment_method;
        if (!reference && (method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER || method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CHECK)) {
            throw new common_1.BadRequestException('Escribe la referencia de la transferencia o el cheque.');
        }
        if (reference && method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER) {
            await this.posShifts.assertTransferReferencesAreNew(tenantId, [{ amount_mxn: 0, reference }]);
        }
        const ids = dto.allocations.map((item) => item.sales_order_id);
        if (new Set(ids).size !== ids.length) {
            throw new common_1.BadRequestException('Hay una orden repetida en el pago.');
        }
        const usd = dto.currency === 'USD';
        const dailyRate = await this.dailyRate(tenantId);
        if (usd && !dailyRate) {
            throw new common_1.BadRequestException('No hay tipo de cambio del día para recibir dólares.');
        }
        if (dto.exchange_rate && dailyRate && Math.abs(dto.exchange_rate - dailyRate) > 0.00001) {
            throw new common_1.BadRequestException('El tipo de cambio del día cambió. Vuelve a abrir el cliente.');
        }
        let payments = [];
        let credit;
        try {
            ({ credit, payments } = await this.dataSource.transaction((manager) => this.apply(manager, { tenantId, dto, branch, shiftId: shift.id, collectorId: collector.id, reference, dailyRate })));
        }
        catch (error) {
            const winner = await this.creditPaymentRepo.findOne({ where: { tenant_id: tenantId, request_id: dto.request_id } });
            if (winner)
                return this.view(winner);
            throw error;
        }
        await this.salesOrders.capturePosPayments(tenantId, collector.id, payments);
        await this.stampPending(credit, collector.id);
        return this.view(await this.creditPaymentRepo.findOneByOrFail({ id: credit.id }));
    }
    async listRecent(tenantId, userId, branchId) {
        const { branch } = await this.context(tenantId, userId, branchId);
        const rows = await this.dataSource.query(`SELECT cp.id, cp.number, cp.series, cp.created_at, cp.payment_method, cp.currency, cp.amount, cp.amount_mxn,
              cp.complement_status, cp.complement_error, ${CUSTOMER_NAME_SQL} AS customer_name,
              (SELECT COUNT(*) FROM pos_shift_abonos a WHERE a.credit_payment_id = cp.id) AS orders_count
         FROM pos_credit_payments cp JOIN customers c ON c.id = cp.customer_id
        WHERE cp.tenant_id = ? AND cp.billing_branch_id = ?
        ORDER BY cp.created_at DESC LIMIT 30`, [tenantId, branch.id]);
        return rows.map((row) => ({
            ...row,
            folio: (0, credit_payment_util_1.creditPaymentFolio)(Number(row.number), row.series),
            method_label: METHOD_LABELS[String(row.payment_method)] ?? '',
            amount: Number(row.amount),
            amount_mxn: Number(row.amount_mxn),
            orders_count: Number(row.orders_count),
        }));
    }
    async findOne(tenantId, userId, id, branchId) {
        await this.context(tenantId, userId, branchId);
        return this.view(await this.load(tenantId, id));
    }
    async retryComplement(tenantId, userId, id, branchId) {
        await this.context(tenantId, userId, branchId);
        const credit = await this.load(tenantId, id);
        await this.stampPending(credit, userId);
        return this.view(await this.load(tenantId, id));
    }
    async apply(manager, input) {
        const { tenantId, dto, branch } = input;
        const ids = dto.allocations.map((item) => item.sales_order_id);
        const orders = await manager.getRepository(sales_order_entity_1.SalesOrder).find({
            where: { id: (0, typeorm_2.In)(ids), tenant_id: tenantId },
            order: { id: 'ASC' },
            loadEagerRelations: false,
            lock: { mode: 'pessimistic_write' },
        });
        const byId = new Map(orders.map((order) => [order.id, order]));
        const previous = await manager.getRepository(sales_order_payment_entity_1.SalesOrderPayment).find({
            where: { sales_order_id: (0, typeorm_2.In)(ids), tenant_id: tenantId },
        });
        const invoices = await this.invoicesByOrder(tenantId, ids);
        const applied = [];
        for (const item of dto.allocations) {
            const order = byId.get(item.sales_order_id);
            if (!order)
                throw new common_1.NotFoundException('Una de las órdenes ya no existe.');
            if (Number(order.customer_id) !== dto.customer_id) {
                throw new common_1.BadRequestException(`${order.folio} es de otro cliente.`);
            }
            if (order.fiscal_configuration_id !== branch.fiscal_configuration_id) {
                throw new common_1.BadRequestException(`${order.folio} es de otra razón social.`);
            }
            if (!order.is_credit || order.general_status === 'Cancelada') {
                throw new common_1.BadRequestException(`${order.folio} ya no es una orden a crédito vigente.`);
            }
            const paid = previous.filter((payment) => payment.sales_order_id === order.id);
            const notes = await this.salesOrders.vigenteCreditNotesTotal(order);
            const pending = this.salesOrders.buildPaymentSummary(order, paid, notes).amount_pending;
            const own = invoices.get(order.id) ?? [];
            const usdDebt = (0, credit_payment_util_1.usdDebtRates)(own, order, input.dailyRate);
            if (!usdDebt && (0, credit_payment_util_1.usdDebtRate)(own, order)) {
                throw new common_1.BadRequestException('No hay tipo de cambio del día para cobrar una orden en dólares.');
            }
            const amountMxn = (0, credit_payment_util_1.appliedToBalance)(item.amount, dto.currency, pending, usdDebt, (0, credit_payment_util_1.orderPaymentRate)(order, input.dailyRate));
            if (amountMxn == null || amountMxn <= 0) {
                throw new common_1.BadRequestException(`El abono de ${order.folio} no coincide con su saldo actual ($${(usdDebt ? (0, credit_payment_util_1.pendingToday)(pending, usdDebt) : pending).toFixed(2)}). Vuelve a abrir el cliente.`);
            }
            const receivedMxn = dto.currency === 'MXN' ? (0, cash_drawer_1.roundPosMoney)(item.amount) : amountMxn;
            applied.push({ order, item, paid, notes, amountMxn, receivedMxn, usdDebt });
        }
        const series = (await (0, company_folio_util_1.companyFolioScope)(manager, tenantId, branch.fiscal_configuration_id))?.code ?? '';
        const [last] = await manager.query(`SELECT COALESCE(MAX(number), 0) AS number FROM pos_credit_payments WHERE tenant_id = ?${series ? ' AND series = ?' : ''} FOR UPDATE`, series ? [tenantId, series] : [tenantId]);
        const number = Number(last?.number ?? 0) + 1;
        const total = (key) => (0, cash_drawer_1.roundPosMoney)(applied.reduce((sum, row) => sum + key(row), 0));
        const credit = await manager.getRepository(pos_credit_payment_entity_1.PosCreditPayment).save(manager.getRepository(pos_credit_payment_entity_1.PosCreditPayment).create({
            id: (0, uuid_1.v4)(),
            tenant_id: tenantId,
            number,
            series,
            request_id: dto.request_id,
            customer_id: dto.customer_id,
            fiscal_configuration_id: branch.fiscal_configuration_id,
            billing_branch_id: branch.id,
            pos_daily_shift_id: input.shiftId,
            payment_method: dto.payment_method,
            currency: dto.currency,
            amount: total((row) => row.item.amount),
            exchange_rate: dto.currency === 'USD' || applied.some((row) => row.usdDebt) ? input.dailyRate : null,
            amount_mxn: total((row) => row.receivedMxn),
            reference_number: input.reference,
            complement_status: 'pending',
            created_by: input.collectorId,
        }));
        const payments = [];
        for (const row of applied) {
            const { order, item, amountMxn, receivedMxn, usdDebt } = row;
            const payment = manager.getRepository(sales_order_payment_entity_1.SalesOrderPayment).create({
                id: (0, uuid_1.v4)(),
                tenant_id: tenantId,
                sales_order_id: order.id,
                payment_date: new Date((0, unclosed_shift_alert_1.getTodayDateString)()),
                amount: amountMxn,
                currency: 'MXN',
                received_currency: dto.currency,
                received_amount: item.amount,
                exchange_rate: dto.currency === 'USD' || usdDebt ? input.dailyRate : null,
                payment_method: dto.payment_method,
                reference_number: input.reference,
                notes: [
                    `Cobro de créditos ${(0, credit_payment_util_1.creditPaymentFolio)(number, series)}`,
                    ...(usdDebt && dto.currency === 'MXN'
                        ? [`Recibido $${receivedMxn.toFixed(2)} al tipo de cambio del día ${usdDebt.today} (orden a ${usdDebt.invoice})`]
                        : []),
                ].join('. '),
                source: 'pos_cobranza',
                created_by: input.collectorId,
            });
            await manager.getRepository(sales_order_payment_entity_1.SalesOrderPayment).save(payment);
            payments.push(payment);
            const summary = this.salesOrders.buildPaymentSummary(order, [...row.paid, payment], row.notes);
            await manager.getRepository(sales_order_entity_1.SalesOrder).update({ id: order.id, tenant_id: tenantId }, { payment_status: summary.payment_status, updated_by: input.collectorId });
            const only = (method) => (dto.payment_method === method ? receivedMxn : 0);
            await manager.getRepository(pos_shift_abono_entity_1.PosShiftAbono).save(manager.getRepository(pos_shift_abono_entity_1.PosShiftAbono).create({
                id: (0, uuid_1.v4)(),
                tenant_id: tenantId,
                sales_order_id: order.id,
                pos_daily_shift_id: input.shiftId,
                sales_order_payment_id: payment.id,
                payment_method: dto.payment_method,
                amount_mxn: receivedMxn,
                amount_cash_mxn: only(pos_sale_payment_method_enum_1.PosSalePaymentMethod.CASH),
                amount_transfer_mxn: only(pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER),
                amount_card_mxn: only(pos_sale_payment_method_enum_1.PosSalePaymentMethod.CARD),
                amount_check_mxn: only(pos_sale_payment_method_enum_1.PosSalePaymentMethod.CHECK),
                reference_number: input.reference,
                credit_payment_id: credit.id,
                received_currency: dto.currency,
                received_amount: item.amount,
                balance_after_mxn: summary.amount_pending,
                created_by: input.collectorId,
            }));
        }
        return { credit, payments };
    }
    async stampPending(credit, userId) {
        const claim = await this.dataSource.query(`UPDATE pos_credit_payments SET complement_status = 'stamping', updated_at = NOW()
        WHERE id = ? AND (complement_status IN ('pending', 'failed')
           OR (complement_status = 'stamping' AND updated_at < NOW() - INTERVAL 5 MINUTE))`, [credit.id]);
        if (!claim?.affectedRows)
            return;
        let status = 'failed';
        let message = null;
        try {
            const abonos = await this.abonoRepo.find({ where: { credit_payment_id: credit.id }, order: { created_at: 'ASC' } });
            for (const abono of abonos.filter((row) => !row.complement_invoice_id)) {
                const done = (await this.complements.findForOrder(credit.tenant_id, abono.sales_order_id)).find((invoice) => (0, credit_note_util_1.isInvoiceVigente)(invoice) &&
                    this.complements.documentsOf(invoice).some((document) => document.payment_id === abono.sales_order_payment_id));
                if (done) {
                    abono.complement_invoice_id = done.id;
                    await this.abonoRepo.update({ id: abono.id }, { complement_invoice_id: done.id });
                }
            }
            const missing = abonos.filter((abono) => !abono.complement_invoice_id);
            const payments = await this.dataSource.getRepository(sales_order_payment_entity_1.SalesOrderPayment).find({
                where: { id: (0, typeorm_2.In)(missing.map((abono) => abono.sales_order_payment_id)), tenant_id: credit.tenant_id },
            });
            const appliedOf = new Map(payments.map((payment) => [payment.id, Number(payment.amount)]));
            const result = missing.length
                ? await this.complements.stamp(credit.tenant_id, userId, (0, credit_payment_util_1.creditPaymentFolio)(credit.number, credit.series), [
                    {
                        paymentDate: (0, payment_cfdi_util_1.paymentComplementFecha)(new Date(credit.created_at)),
                        paymentMethod: credit.payment_method,
                        reference: credit.reference_number,
                        currency: credit.currency,
                        exchangeRate: credit.exchange_rate == null ? null : Number(credit.exchange_rate),
                        lines: missing.map((abono) => ({
                            salesOrderId: abono.sales_order_id,
                            paymentId: abono.sales_order_payment_id,
                            amount: Number(abono.received_amount),
                            amountMxn: appliedOf.get(abono.sales_order_payment_id) ?? Number(abono.amount_mxn),
                            settles: Number(abono.balance_after_mxn) <= 0.009,
                        })),
                    },
                ], { credit_payment_id: credit.id, credit_payment_folio: (0, credit_payment_util_1.creditPaymentFolio)(credit.number, credit.series) })
                : null;
            for (const { invoice, documents } of result?.stamped ?? []) {
                await this.abonoRepo.update({ sales_order_payment_id: (0, typeorm_2.In)(documents.map((document) => document.payment_id)) }, { complement_invoice_id: invoice.id });
            }
            if (result?.failed.length) {
                message = [...new Set(result.failed.map((item) => item.reason))].join(' ');
            }
            else {
                const stamped = result?.stamped.length || abonos.some((abono) => abono.complement_invoice_id);
                status = stamped ? 'stamped' : 'none';
            }
        }
        catch (error) {
            message = error instanceof Error ? error.message : 'No se pudo timbrar el complemento de pago';
            this.logger.error(`Complemento del cobro ${(0, credit_payment_util_1.creditPaymentFolio)(credit.number, credit.series)}: ${message}`);
        }
        await this.creditPaymentRepo.update({ id: credit.id }, { complement_status: status, complement_error: message?.slice(0, 500) ?? null });
    }
    async view(credit) {
        const manager = this.dataSource.manager;
        const abonos = await this.abonoRepo.find({ where: { credit_payment_id: credit.id }, order: { created_at: 'ASC' } });
        const [orders, customer, branch, cashier, invoices, balance] = await Promise.all([
            manager.getRepository(sales_order_entity_1.SalesOrder).find({
                where: { id: (0, typeorm_2.In)(abonos.map((abono) => abono.sales_order_id)) },
                select: { id: true, folio: true, created_at: true, currency: true, exchange_rate: true },
                loadEagerRelations: false,
            }),
            manager.getRepository(customer_entity_1.Customer).findOne({ where: { id: credit.customer_id, tenant_id: credit.tenant_id } }),
            manager.getRepository(billing_branch_entity_1.BillingBranch).findOne({
                where: { id: credit.billing_branch_id },
                relations: ['fiscal_configuration'],
            }),
            manager.getRepository(user_entity_1.User).findOne({ where: { id: credit.created_by } }),
            this.invoicesByOrder(credit.tenant_id, abonos.map((abono) => abono.sales_order_id)),
            this.customerBalance(credit),
        ]);
        const complementIds = [...new Set(abonos.map((abono) => abono.complement_invoice_id).filter((id) => !!id))];
        const complements = complementIds.length
            ? await manager.getRepository(electronic_invoice_entity_1.ElectronicInvoice).find({
                where: { id: (0, typeorm_2.In)(complementIds) },
                select: { id: true, uuid: true, series: true, folio: true },
            })
            : [];
        const orderOf = new Map(orders.map((order) => [order.id, order]));
        const lines = abonos
            .map((abono) => {
            const order = orderOf.get(abono.sales_order_id);
            const income = invoices
                .get(abono.sales_order_id)
                ?.find((invoice) => invoice.tipo_comprobante === 'I' && invoice.invoice_role !== 'advance' && (0, credit_note_util_1.isInvoiceVigente)(invoice));
            const invoiceRate = (0, credit_payment_util_1.usdDebtRate)(invoices.get(abono.sales_order_id) ?? [], order ?? {});
            const balanceMxn = Number(abono.balance_after_mxn ?? 0);
            return {
                sales_order_id: abono.sales_order_id,
                folio: order?.folio ?? '—',
                order_date: order?.created_at ?? null,
                invoice: income ? [income.series, income.folio].filter(Boolean).join(' ') : null,
                amount: Number(abono.received_amount),
                amount_mxn: Number(abono.amount_mxn),
                balance_mxn: balanceMxn,
                balance_usd: invoiceRate ? (0, credit_payment_util_1.pendingInUsd)(balanceMxn, invoiceRate) : null,
                complement_invoice_id: abono.complement_invoice_id,
            };
        })
            .sort((a, b) => +new Date(a.order_date ?? 0) - +new Date(b.order_date ?? 0));
        const data = {
            folio: (0, credit_payment_util_1.creditPaymentFolio)(credit.number, credit.series),
            created_at: credit.created_at,
            customer_name: (customer && (0, pos_sale_collection_mapper_1.formatCustomerDisplayName)(customer)) || '',
            cashier_name: [cashier?.first_name, cashier?.last_name].filter(Boolean).join(' '),
            branch_name: [branch?.code, branch?.city].filter(Boolean).join(' '),
            method_label: `${METHOD_LABELS[credit.payment_method] ?? ''}${credit.currency === 'USD' ? ' en dolares' : ''}`,
            reference: credit.reference_number,
            currency: credit.currency,
            amount: Number(credit.amount),
            exchange_rate: credit.exchange_rate == null ? null : Number(credit.exchange_rate),
            amount_mxn: Number(credit.amount_mxn),
            lines,
            customer_balance_mxn: balance,
            complements: complements.map((invoice) => ({
                id: invoice.id,
                folio: [invoice.series, invoice.folio].filter(Boolean).join(' '),
                uuid: invoice.uuid ?? '',
            })),
            complement_pending: ['pending', 'stamping', 'failed'].includes(credit.complement_status),
        };
        const escpos = await this.receipts.buildCorteTicketBase64(credit.tenant_id, credit.fiscal_configuration_id, credit.billing_branch_id, (0, credit_payment_util_1.buildCreditPaymentTicketLines)(data), branch?.fiscal_configuration?.razon_social ?? '');
        return {
            id: credit.id,
            ...data,
            complement_status: credit.complement_status,
            complement_error: credit.complement_error,
            ticket: { escpos_base64: escpos, print_mode: 'raw_escpos_base64' },
        };
    }
    async customerBalance(credit) {
        const [row] = await this.dataSource.query(`SELECT COALESCE(SUM(so.total - COALESCE(p.paid, 0)), 0) AS pending ${OPEN_CREDIT_SQL} AND so.customer_id = ?`, [credit.tenant_id, credit.tenant_id, credit.fiscal_configuration_id, credit.customer_id]);
        const adjustments = await this.usdDebtAdjustments(credit.tenant_id, credit.fiscal_configuration_id, credit.customer_id);
        return (0, cash_drawer_1.roundPosMoney)(Number(row?.pending ?? 0) + (adjustments.get(credit.customer_id) ?? 0));
    }
    async usdDebtAdjustments(tenantId, fiscalId, customerId) {
        const result = new Map();
        const rows = await this.dataSource.query(`SELECT so.id, so.customer_id, so.currency, so.exchange_rate, so.total - COALESCE(p.paid, 0) AS pending ${OPEN_CREDIT_SQL}
          AND (so.currency = 'USD' OR EXISTS (SELECT 1 FROM electronic_invoices e WHERE e.tenant_id = so.tenant_id
            AND e.source_module = 'sales_orders' AND e.source_id = so.id AND e.currency = 'USD'))
          ${customerId == null ? '' : 'AND so.customer_id = ?'}`, [tenantId, tenantId, fiscalId, ...(customerId == null ? [] : [customerId])]);
        if (!rows.length)
            return result;
        const [dailyRate, invoices] = await Promise.all([
            this.dailyRate(tenantId),
            this.invoicesByOrder(tenantId, rows.map((row) => String(row.id))),
        ]);
        for (const row of rows) {
            const rates = (0, credit_payment_util_1.usdDebtRates)(invoices.get(String(row.id)) ?? [], row, dailyRate);
            if (!rates)
                continue;
            const pending = (0, cash_drawer_1.roundPosMoney)(Number(row.pending));
            const id = Number(row.customer_id);
            result.set(id, (result.get(id) ?? 0) + (0, credit_payment_util_1.pendingToday)(pending, rates) - pending);
        }
        return result;
    }
    async load(tenantId, id) {
        const credit = await this.creditPaymentRepo.findOne({ where: { id, tenant_id: tenantId } });
        if (!credit)
            throw new common_1.NotFoundException('Cobro de créditos no encontrado');
        return credit;
    }
    async context(tenantId, userId, branchId, collectorId) {
        const enabled = await (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.dataSource.query(sql, params), tenantId, tenant_submodule_util_1.POS_CREDIT_PAYMENTS_SUBMODULE);
        if (!enabled) {
            throw new common_1.ForbiddenException('El cobro de créditos no está activo en esta organización.');
        }
        const caja = await this.posShifts.cajaContext(tenantId, userId, branchId, collectorId);
        const branch = await this.dataSource
            .getRepository(billing_branch_entity_1.BillingBranch)
            .findOne({ where: { id: caja.branchId, fiscal_configuration: { tenant_id: tenantId } } });
        if (!branch?.fiscal_configuration_id) {
            throw new common_1.BadRequestException('La sucursal de esta caja no tiene razón social.');
        }
        return { collector: caja.collector, branch };
    }
    async dailyRate(tenantId) {
        const row = await this.exchangeRates.getDailyRate(tenantId);
        const rate = Number(row?.exchange_rate ?? 0);
        return rate > 0 ? rate : null;
    }
    async invoicesByOrder(tenantId, ids) {
        const map = new Map();
        if (!ids.length)
            return map;
        const links = await (0, grouped_invoice_util_1.loadGroupedInvoiceLinks)(this.dataSource.manager, tenantId, ids);
        const grouped = [...new Set(links.map((link) => link.electronic_invoice_id))];
        const found = await this.dataSource.query(`SELECT id, source_id, uuid, series, folio, total, COALESCE(tipo_comprobante, 'I') AS tipo_comprobante, invoice_role,
              related_invoice_id, stamp_status, sat_status, LOCATE('MetodoPago="PPD"', xml_stamped) > 0 AS is_ppd, currency,
              REGEXP_SUBSTR(xml_stamped, 'TipoCambio="[0-9.]+"') AS rate_attribute
         FROM electronic_invoices
        WHERE tenant_id = ? AND ((source_module = 'sales_orders' AND source_id IN (${ids.map(() => '?').join(', ')}))
          ${grouped.length ? `OR id IN (${grouped.map(() => '?').join(', ')})` : ''})
        ORDER BY is_ppd DESC, total DESC`, [tenantId, ...ids, ...grouped]);
        for (const row of (0, grouped_invoice_util_1.spreadGroupedInvoices)(found, links, ids))
            map.set(row.source_id, [...(map.get(row.source_id) ?? []), row]);
        return map;
    }
};
exports.PosCreditPaymentService = PosCreditPaymentService;
exports.PosCreditPaymentService = PosCreditPaymentService = PosCreditPaymentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectRepository)(pos_credit_payment_entity_1.PosCreditPayment)),
    __param(2, (0, typeorm_1.InjectRepository)(pos_shift_abono_entity_1.PosShiftAbono)),
    __param(4, (0, common_1.Inject)((0, common_1.forwardRef)(() => sales_order_service_1.SalesOrderService))),
    __param(5, (0, common_1.Inject)((0, common_1.forwardRef)(() => sales_order_pos_receipt_service_1.SalesOrderPosReceiptService))),
    __param(6, (0, common_1.Inject)((0, common_1.forwardRef)(() => payment_complement_service_1.PaymentComplementService))),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        pos_shifts_service_1.PosShiftsService,
        sales_order_service_1.SalesOrderService,
        sales_order_pos_receipt_service_1.SalesOrderPosReceiptService,
        payment_complement_service_1.PaymentComplementService,
        exchange_rate_service_1.ExchangeRateService])
], PosCreditPaymentService);
//# sourceMappingURL=pos-credit-payment.service.js.map