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
var ReceivablePaymentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReceivablePaymentService = void 0;
exports.distributePayment = distributePayment;
exports.explicitParts = explicitParts;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const uuid_1 = require("uuid");
const bank_account_entity_1 = require("../../../entities/accounting/bank-account.entity");
const receivable_payment_entity_1 = require("../../../entities/accounting/receivable-payment.entity");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
const sales_order_payment_entity_1 = require("../../../entities/sales-orders/sales-order-payment.entity");
const company_folio_util_1 = require("../../billing/utils/company-folio.util");
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
const payment_complement_service_1 = require("../../sales-orders/services/payment-complement.service");
const order_document_service_1 = require("../../sales-orders/services/order-document.service");
const sales_order_service_1 = require("../../sales-orders/services/sales-order.service");
const customer_debt_ledger_util_1 = require("../utils/customer-debt-ledger.util");
const receivables_util_1 = require("../utils/receivables.util");
const receivables_service_1 = require("./receivables.service");
function distributePayment(documents, amount) {
    let left = amount;
    return [...documents]
        .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.date.localeCompare(b.date) || a.folio.localeCompare(b.folio))
        .map((document) => {
        const part = (0, customer_debt_ledger_util_1.roundDebtMoney)(Math.min(left, document.balance));
        left = (0, customer_debt_ledger_util_1.roundDebtMoney)(left - part);
        return { document, amount: part };
    })
        .filter((part) => part.amount > 0.009);
}
function explicitParts(documents, orderIds, amounts, total) {
    if (amounts.length !== orderIds.length)
        throw new common_1.BadRequestException('Falta indicar cuánto se aplica a cada venta.');
    if (Math.abs(amounts.reduce((sum, value) => sum + value, 0) - total) > 0.005) {
        throw new common_1.BadRequestException('Lo aplicado a cada venta no suma el importe del pago.');
    }
    const byId = new Map(documents.map((document) => [document.sales_order_id, document]));
    return orderIds.map((id, index) => {
        const document = byId.get(id);
        if (amounts[index] > document.balance + 0.001) {
            throw new common_1.BadRequestException(`Lo aplicado a ${document.folio} pasa de su saldo ($${document.balance.toFixed(2)}).`);
        }
        return { document, amount: (0, customer_debt_ledger_util_1.roundDebtMoney)(amounts[index]) };
    });
}
let ReceivablePaymentService = ReceivablePaymentService_1 = class ReceivablePaymentService {
    dataSource;
    receivables;
    salesOrders;
    complements;
    orderDocuments;
    logger = new common_1.Logger(ReceivablePaymentService_1.name);
    constructor(dataSource, receivables, salesOrders, complements, orderDocuments) {
        this.dataSource = dataSource;
        this.receivables = receivables;
        this.salesOrders = salesOrders;
        this.complements = complements;
        this.orderDocuments = orderDocuments;
    }
    create(tenantId, userId, dto) {
        return this.exclusive(tenantId, () => this.register(tenantId, userId, dto));
    }
    async register(tenantId, userId, dto) {
        const today = (0, unclosed_shift_alert_1.getTodayDateString)();
        if (dto.payment_date > today)
            throw new common_1.BadRequestException('La fecha del pago no puede ser futura.');
        const reference = dto.reference_number?.trim();
        if (!reference && [pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER, pos_sale_payment_method_enum_1.PosSalePaymentMethod.CHECK].includes(dto.payment_method)) {
            throw new common_1.BadRequestException('Escribe la referencia de la transferencia o el cheque.');
        }
        const { documents: found, parties } = await this.receivables.documents(tenantId, { orderIds: dto.order_ids, cutDate: '9999-12-31' });
        const documents = found.filter((document) => document.balance > 0.009);
        const pending = (0, customer_debt_ledger_util_1.roundDebtMoney)(documents.reduce((total, document) => total + document.balance, 0));
        if (documents.length !== dto.order_ids.length || Math.abs(pending - dto.expected_pending) > 0.01) {
            throw new common_1.BadRequestException('El saldo de estas ventas cambió. Actualiza y revisa antes de registrar el pago.');
        }
        if (new Set(documents.map((document) => (0, receivables_util_1.receivableGroupKey)(parties.get(document.customer_id)))).size > 1) {
            throw new common_1.BadRequestException('El pago debe ser de un solo cliente o razón social.');
        }
        if (new Set(documents.map((document) => document.fiscal_configuration_id)).size > 1) {
            throw new common_1.BadRequestException('Las ventas son de distintas razones sociales de tu empresa. Regístralas por separado.');
        }
        const remission = documents.find((document) => !document.invoice);
        if (remission && (await this.orderDocuments.usesFolios(tenantId))) {
            throw new common_1.BadRequestException(`${remission.folio} es remisión. Factúrala antes de aplicar el pago.`);
        }
        if (documents.some((document) => document.currency !== 'MXN')) {
            throw new common_1.BadRequestException('Aquí solo se cobran ventas en pesos. Las de dólares se cobran desde la orden.');
        }
        if (dto.amount > pending + 0.001)
            throw new common_1.BadRequestException(`El pago pasa del saldo ($${pending.toFixed(2)}).`);
        for (const document of documents.filter((item) => item.invoice)) {
            const quote = await this.salesOrders.getPaymentQuote(document.sales_order_id, tenantId, dto.payment_date);
            if (quote.enabled && quote.usd_debt) {
                throw new common_1.BadRequestException(`La factura de ${document.folio} está en dólares. Cóbrala desde la orden.`);
            }
        }
        const parts = dto.amounts
            ? explicitParts(documents, dto.order_ids, dto.amounts, dto.amount)
            : distributePayment(documents, dto.amount);
        const account = await this.account(tenantId, dto, documents[0].fiscal_configuration_id);
        const header = await this.createHeader(tenantId, userId, account?.id ?? null, documents[0].fiscal_configuration_id);
        const lines = [];
        const paid = [];
        let failure = null;
        for (const { document, amount } of parts) {
            try {
                const { payment, summary } = await this.salesOrders.createPayment(document.sales_order_id, {
                    amount,
                    payment_date: dto.payment_date,
                    payment_method: dto.payment_method,
                    currency: 'MXN',
                    reference_number: reference,
                    notes: parts.length > 1 ? `${header.folio}: pago de ${parts.length} ventas por $${dto.amount.toFixed(2)}` : header.folio,
                }, tenantId, userId);
                await this.dataSource.getRepository(sales_order_payment_entity_1.SalesOrderPayment).update({ id: payment.id, tenant_id: tenantId }, { receivable_payment_id: header.id });
                paid.push({ folio: document.folio, amount, balance: (0, customer_debt_ledger_util_1.roundDebtMoney)(document.balance - amount) });
                lines.push({
                    salesOrderId: document.sales_order_id,
                    paymentId: payment.id,
                    amount,
                    amountMxn: amount,
                    settles: summary.payment_status === 'Pagado',
                });
            }
            catch (error) {
                failure = `${document.folio}: ${error instanceof Error ? error.message : 'no se pudo registrar el pago'}`;
                this.logger.error(`Pago ${header.folio}: ${failure}`);
                break;
            }
        }
        if (!paid.length) {
            await this.dataSource.getRepository(receivable_payment_entity_1.ReceivablePayment).delete({ id: header.id });
            throw new common_1.BadRequestException(failure ?? 'No se registró ningún pago.');
        }
        const complement = await this.stampComplement(tenantId, userId, dto, header, account, lines);
        return {
            id: header.id,
            folio: header.folio,
            amount: (0, customer_debt_ledger_util_1.roundDebtMoney)(paid.reduce((total, row) => total + row.amount, 0)),
            orders: paid,
            failure,
            complement,
        };
    }
    async stampComplement(tenantId, userId, dto, header, account, lines) {
        let status;
        let message = null;
        let invoiceIds = [];
        try {
            const result = await this.complements.stamp(tenantId, userId, header.folio, [
                {
                    paymentDate: dto.payment_date,
                    paymentMethod: dto.payment_method,
                    reference: dto.reference_number?.trim() || null,
                    currency: 'MXN',
                    exchangeRate: null,
                    depositAccount: account ? { number: account.account_number, bankRfc: account.bank_rfc } : null,
                    lines,
                },
            ], { receivable_payment_id: header.id });
            invoiceIds = result.stamped.map((item) => item.invoice.id);
            status = result.failed.length ? 'failed' : result.stamped.length ? 'stamped' : 'none';
            if (result.failed.length)
                message = [...new Set(result.failed.map((item) => item.reason))].join(' ');
        }
        catch (error) {
            status = 'failed';
            message = error instanceof Error ? error.message : 'No se pudo timbrar el complemento de pago';
            this.logger.error(`Complemento ${header.folio}: ${message}`);
        }
        message = message?.slice(0, 500) ?? null;
        await this.dataSource
            .getRepository(receivable_payment_entity_1.ReceivablePayment)
            .update({ id: header.id }, { complement_status: status, complement_message: message });
        return { status, message, invoice_ids: invoiceIds };
    }
    async account(tenantId, dto, fiscalId) {
        if (!dto.bank_account_id || dto.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CASH)
            return null;
        const account = await this.dataSource
            .getRepository(bank_account_entity_1.BankAccount)
            .findOne({ where: { id: dto.bank_account_id, tenant_id: tenantId, is_active: true } });
        if (!account)
            throw new common_1.BadRequestException('La cuenta de depósito ya no está activa.');
        if (account.fiscal_configuration_id !== fiscalId) {
            throw new common_1.BadRequestException('La cuenta de depósito es de otra razón social.');
        }
        return account;
    }
    async createHeader(tenantId, userId, bankAccountId, companyId) {
        const repo = this.dataSource.getRepository(receivable_payment_entity_1.ReceivablePayment);
        const scope = await (0, company_folio_util_1.companyFolioScope)(this.dataSource, tenantId, companyId);
        const folio = await (0, company_folio_util_1.nextFolio)(this.dataSource, 'acc_receivable_payments', tenantId, 'PAG', scope, 5);
        return repo.save(repo.create({ id: (0, uuid_1.v4)(), tenant_id: tenantId, folio, bank_account_id: bankAccountId, created_by: userId }));
    }
    async exclusive(tenantId, action) {
        const runner = this.dataSource.createQueryRunner();
        const key = `receivables:${tenantId}`;
        try {
            const [row] = await runner.query('SELECT GET_LOCK(?, 15) AS free', [key]);
            if (Number(row?.free) !== 1) {
                throw new common_1.BadRequestException('Se está registrando otro pago. Intenta de nuevo en unos segundos.');
            }
            try {
                return await action();
            }
            finally {
                await runner.query('SELECT RELEASE_LOCK(?)', [key]);
            }
        }
        finally {
            await runner.release();
        }
    }
};
exports.ReceivablePaymentService = ReceivablePaymentService;
exports.ReceivablePaymentService = ReceivablePaymentService = ReceivablePaymentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        receivables_service_1.ReceivablesService,
        sales_order_service_1.SalesOrderService,
        payment_complement_service_1.PaymentComplementService,
        order_document_service_1.OrderDocumentService])
], ReceivablePaymentService);
//# sourceMappingURL=receivable-payment.service.js.map