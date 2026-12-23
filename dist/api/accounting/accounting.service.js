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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountingService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const sales_order_entity_1 = require("../../entities/sales-orders/sales-order.entity");
const pos_sale_collection_entity_1 = require("../../entities/pos/pos-sale-collection.entity");
const pos_daily_shift_entity_1 = require("../../entities/pos/pos-daily-shift.entity");
const pos_daily_shift_status_enum_1 = require("../../entities/pos/pos-daily-shift-status.enum");
const electronic_invoice_entity_1 = require("../../entities/electronic-invoicing/electronic-invoice.entity");
const purchase_order_batch_entity_1 = require("../../entities/purchase-orders/purchase-order-batch.entity");
const vendor_entity_1 = require("../../entities/vendor/vendor.entity");
const vendor_credit_ledger_service_1 = require("../vendor/services/vendor-credit-ledger.service");
const vendor_profile_util_1 = require("../vendor/utils/vendor-profile.util");
const purchase_order_payable_total_util_1 = require("../purchase-orders/utils/purchase-order-payable-total.util");
const user_entity_1 = require("../../entities/users/user.entity");
const pos_shifts_service_1 = require("../pos-shifts/pos-shifts.service");
const exchange_rate_service_1 = require("../exchange-rate/exchange-rate.service");
const query_accounting_base_dto_1 = require("./dto/query-accounting-base.dto");
const pos_sale_collection_mapper_1 = require("../pos-shifts/mappers/pos-sale-collection.mapper");
const unclosed_shift_alert_1 = require("../pos-shifts/utils/unclosed-shift-alert");
const sales_order_payment_entity_1 = require("../../entities/sales-orders/sales-order-payment.entity");
const quotation_entity_1 = require("../../entities/quotations/quotation.entity");
const advance_shift_payment_entity_1 = require("../../entities/pos/advance-shift-payment.entity");
const advance_credit_util_1 = require("../customers/utils/advance-credit.util");
const sales_order_payment_display_util_1 = require("../sales-orders/utils/sales-order-payment-display.util");
const credit_note_util_1 = require("../sales-orders/utils/credit-note.util");
const pos_collection_payment_totals_util_1 = require("./utils/pos-collection-payment-totals.util");
const excel_export_util_1 = require("../../common/utils/excel-export.util");
const accounts_payable_currency_util_1 = require("./utils/accounts-payable-currency.util");
const accounts_receivable_currency_util_1 = require("./utils/accounts-receivable-currency.util");
const WALK_IN_FISCAL_NAME = 'VENTA DE MOSTRADOR';
const WALK_IN_DISPLAY_NAME = 'Público en General';
const POS_COLLECTION_PAYMENT_FILTER_LABELS = {
    [query_accounting_base_dto_1.PosCollectionPaymentMethodFilter.CASH]: 'Efectivo',
    [query_accounting_base_dto_1.PosCollectionPaymentMethodFilter.TRANSFER]: 'Transferencia',
    [query_accounting_base_dto_1.PosCollectionPaymentMethodFilter.CARD]: 'Tarjeta',
    [query_accounting_base_dto_1.PosCollectionPaymentMethodFilter.CHECK]: 'Cheque',
    [query_accounting_base_dto_1.PosCollectionPaymentMethodFilter.CREDIT]: 'Crédito',
};
const RECEIVABLE_CREDIT_CUSTOMER_SQL = `EXISTS (
  SELECT 1 FROM customer_credits cc
  WHERE cc.tenant_id = so.tenant_id
    AND cc.customer_id = so.customer_id
    AND cc.fiscal_configuration_id = so.fiscal_configuration_id
    AND cc.credit_enabled = 1
)`;
let AccountingService = class AccountingService {
    salesOrderRepo;
    collectionRepo;
    dailyShiftRepo;
    electronicInvoiceRepo;
    purchaseOrderRepo;
    vendorRepo;
    userRepo;
    posShiftsService;
    exchangeRateService;
    vendorCreditLedger;
    constructor(salesOrderRepo, collectionRepo, dailyShiftRepo, electronicInvoiceRepo, purchaseOrderRepo, vendorRepo, userRepo, posShiftsService, exchangeRateService, vendorCreditLedger) {
        this.salesOrderRepo = salesOrderRepo;
        this.collectionRepo = collectionRepo;
        this.dailyShiftRepo = dailyShiftRepo;
        this.electronicInvoiceRepo = electronicInvoiceRepo;
        this.purchaseOrderRepo = purchaseOrderRepo;
        this.vendorRepo = vendorRepo;
        this.userRepo = userRepo;
        this.posShiftsService = posShiftsService;
        this.exchangeRateService = exchangeRateService;
        this.vendorCreditLedger = vendorCreditLedger;
    }
    async getPosSummary(tenantId, filters) {
        const period = filters.period ?? query_accounting_base_dto_1.AccountingReportPeriod.MONTH;
        const { from: shiftFrom, to: shiftTo } = (0, unclosed_shift_alert_1.resolvePosCalendarRange)(period, filters.date_from, filters.date_to);
        const terminalRows = await this.salesOrderRepo
            .createQueryBuilder('so')
            .innerJoin('so.terminal_user', 'terminal_user')
            .leftJoin('so.warehouse', 'warehouse')
            .select('terminal_user.id', 'terminal_user_id')
            .addSelect('terminal_user.first_name', 'first_name')
            .addSelect('terminal_user.last_name', 'last_name')
            .addSelect('COUNT(so.id)', 'sales_count')
            .addSelect('COALESCE(SUM(so.total), 0)', 'amount_sold')
            .where('so.tenant_id = :tenantId', { tenantId })
            .andWhere(this.posBranchSql(), { branchId: filters.billing_branch_id })
            .andWhere('so.sales_order_type = :posType', { posType: 'POS' })
            .andWhere('so.general_status != :cancelled', { cancelled: 'Cancelada' })
            .andWhere(`${(0, unclosed_shift_alert_1.posCalendarDateSql)('so.created_at')} >= :shiftFrom`, { shiftFrom })
            .andWhere(`${(0, unclosed_shift_alert_1.posCalendarDateSql)('so.created_at')} <= :shiftTo`, { shiftTo })
            .groupBy('terminal_user.id')
            .addGroupBy('terminal_user.first_name')
            .addGroupBy('terminal_user.last_name')
            .orderBy('sales_count', 'DESC')
            .getRawMany();
        const enteredOrders = await this.loadPosEnteredOrders(tenantId, filters.billing_branch_id, shiftFrom, shiftTo);
        const stampedInvoiceSql = this.stampedInvoiceExistsSql('so');
        const walkInSql = this.walkInCustomerSql('customer');
        const collectionRows = await this.collectionRepo
            .createQueryBuilder('collection')
            .innerJoin('collection.sales_order', 'so')
            .innerJoin('collection.pos_daily_shift', 'shift')
            .innerJoin('collection.customer', 'customer')
            .select('COUNT(collection.id)', 'orders_collected')
            .addSelect('COALESCE(SUM(collection.order_total_mxn), 0)', 'amount_collected')
            .addSelect(`SUM(CASE WHEN ${walkInSql} AND NOT ${stampedInvoiceSql} THEN 1 ELSE 0 END)`, 'walk_in_count')
            .addSelect(`SUM(CASE WHEN ${stampedInvoiceSql} THEN 1 ELSE 0 END)`, 'invoiced_count')
            .addSelect(`SUM(CASE WHEN ${(0, pos_collection_payment_totals_util_1.paymentMethodMatchSql)('credit')} THEN 1 ELSE 0 END)`, 'credit_count')
            .where('collection.tenant_id = :tenantId', { tenantId })
            .andWhere('shift.billing_branch_id = :branchId', {
            branchId: filters.billing_branch_id,
        })
            .andWhere('shift.shift_date >= :shiftFrom', { shiftFrom })
            .andWhere('shift.shift_date <= :shiftTo', { shiftTo })
            .setParameters({
            walkInFiscal: WALK_IN_FISCAL_NAME,
            walkInName: WALK_IN_DISPLAY_NAME,
        })
            .getRawOne();
        const shiftStats = await this.dailyShiftRepo
            .createQueryBuilder('shift')
            .leftJoin('shift.partial_shifts', 'partial')
            .select('COUNT(DISTINCT shift.id)', 'daily_shifts_count')
            .addSelect('COUNT(partial.id)', 'partial_shifts_count')
            .where('shift.tenant_id = :tenantId', { tenantId })
            .andWhere('shift.billing_branch_id = :branchId', {
            branchId: filters.billing_branch_id,
        })
            .andWhere('shift.shift_date >= :shiftFrom', { shiftFrom })
            .andWhere('shift.shift_date <= :shiftTo', { shiftTo })
            .getRawOne();
        const openDailyShift = await this.dailyShiftRepo.findOne({
            where: {
                tenant_id: tenantId,
                billing_branch_id: filters.billing_branch_id,
                status: pos_daily_shift_status_enum_1.PosDailyShiftStatus.OPEN,
            },
            relations: ['partial_shifts'],
            order: { created_at: 'DESC' },
        });
        const ordersCollected = Number(collectionRows?.orders_collected || 0);
        const amountCollected = Number(collectionRows?.amount_collected || 0);
        const amountEntered = enteredOrders.reduce((sum, order) => sum + order.total, 0);
        const pendingOrders = enteredOrders.filter((order) => order.payment_status === 'Pendiente');
        const amountPending = pendingOrders.reduce((sum, order) => sum + order.total, 0);
        const shippingOrders = enteredOrders.filter((order) => order.for_shipping);
        const shippingPending = shippingOrders.filter((order) => order.payment_status === 'Pendiente');
        const amountShipping = shippingOrders.reduce((sum, order) => sum + order.total, 0);
        const walkInCount = Number(collectionRows?.walk_in_count || 0);
        const invoicedCount = Number(collectionRows?.invoiced_count || 0);
        const creditCount = Number(collectionRows?.credit_count || 0);
        const dailyShiftsCount = Number(shiftStats?.daily_shifts_count || 0);
        const partialShiftsCount = Number(shiftStats?.partial_shifts_count || 0);
        const periodShift = await this.dailyShiftRepo.findOne({
            where: {
                tenant_id: tenantId,
                billing_branch_id: filters.billing_branch_id,
                shift_date: (0, typeorm_2.Between)(shiftFrom, shiftTo),
            },
            relations: ['terminal_user'],
            order: { shift_date: 'DESC', created_at: 'DESC' },
        });
        const cobranzaTerminal = periodShift?.terminal_user ?? null;
        const openShiftDate = openDailyShift ? (0, unclosed_shift_alert_1.toDateOnlyString)(openDailyShift.shift_date) : null;
        const openShiftInPeriod = openDailyShift && openShiftDate && openShiftDate >= shiftFrom && openShiftDate <= shiftTo
            ? openDailyShift
            : null;
        const salesTerminals = terminalRows.map((row) => ({
            terminal_user_id: row.terminal_user_id,
            terminal_name: this.buildUserName(row.first_name, row.last_name),
            sales_count: Number(row.sales_count || 0),
            amount_sold: Number(row.amount_sold || 0),
        }));
        const unclosedShiftAlert = (0, unclosed_shift_alert_1.buildUnclosedShiftAlert)(openDailyShift);
        return {
            filters_applied: {
                billing_branch_id: filters.billing_branch_id,
                period,
                date_from: shiftFrom,
                date_to: shiftTo,
            },
            unclosed_shift_alert: unclosedShiftAlert,
            summary: {
                orders_entered: enteredOrders.length,
                amount_entered: Number(amountEntered.toFixed(2)),
                orders_collected: ordersCollected,
                amount_collected: Number(amountCollected.toFixed(2)),
                orders_pending: pendingOrders.length,
                amount_pending: Number(amountPending.toFixed(2)),
                orders_for_shipping: shippingOrders.length,
                amount_for_shipping: Number(amountShipping.toFixed(2)),
                orders_for_shipping_pending: shippingPending.length,
            },
            entered_orders: enteredOrders,
            sales_terminals: salesTerminals,
            collection_terminal: {
                terminal_user_id: cobranzaTerminal?.id ?? null,
                terminal_name: cobranzaTerminal
                    ? this.buildUserName(cobranzaTerminal.first_name, cobranzaTerminal.last_name)
                    : null,
                orders_collected: ordersCollected,
                amount_collected: amountCollected,
                walk_in_count: walkInCount,
                invoiced_count: invoicedCount,
                credit_count: creditCount,
                daily_shifts_count: dailyShiftsCount,
                partial_shifts_count: partialShiftsCount,
                open_daily_shift: openShiftInPeriod
                    ? {
                        id: openShiftInPeriod.id,
                        shift_date: (0, unclosed_shift_alert_1.toDateOnlyString)(openShiftInPeriod.shift_date),
                        status: openShiftInPeriod.status,
                        is_previous_day: (0, unclosed_shift_alert_1.isPreviousDayOpenShift)(openShiftInPeriod.shift_date),
                        partial_shifts_count: openShiftInPeriod.partial_shifts?.length ?? 0,
                    }
                    : null,
            },
        };
    }
    async getPosTerminalSales(tenantId, terminalUserId, filters) {
        const terminalUser = await this.userRepo.findOne({
            where: { id: terminalUserId, tenant_id: tenantId },
        });
        if (!terminalUser) {
            throw new common_1.NotFoundException('Terminal POS no encontrada');
        }
        const period = filters.period ?? query_accounting_base_dto_1.AccountingReportPeriod.MONTH;
        const { from: shiftFrom, to: shiftTo } = (0, unclosed_shift_alert_1.resolvePosCalendarRange)(period, filters.date_from, filters.date_to);
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const qb = this.salesOrderRepo
            .createQueryBuilder('so')
            .leftJoinAndSelect('so.customer', 'customer')
            .leftJoinAndSelect('so.seller_user', 'seller_user')
            .where('so.tenant_id = :tenantId', { tenantId })
            .andWhere('so.terminal_user_id = :terminalUserId', { terminalUserId })
            .andWhere('so.billing_branch_id = :branchId', {
            branchId: filters.billing_branch_id,
        })
            .andWhere('so.sales_order_type = :posType', { posType: 'POS' })
            .andWhere('so.general_status != :cancelled', { cancelled: 'Cancelada' })
            .andWhere(`${(0, unclosed_shift_alert_1.posCalendarDateSql)('so.created_at')} >= :shiftFrom`, { shiftFrom })
            .andWhere(`${(0, unclosed_shift_alert_1.posCalendarDateSql)('so.created_at')} <= :shiftTo`, { shiftTo })
            .orderBy('so.created_at', 'DESC')
            .skip((page - 1) * limit)
            .take(limit);
        const [orders, total] = await qb.getManyAndCount();
        return {
            terminal_user_id: terminalUserId,
            terminal_name: this.buildUserName(terminalUser.first_name, terminalUser.last_name),
            filters_applied: {
                billing_branch_id: filters.billing_branch_id,
                period,
                date_from: shiftFrom,
                date_to: shiftTo,
            },
            data: orders.map((order) => {
                const customerFields = this.buildCustomerFields(order.customer);
                return {
                    id: order.id,
                    folio: order.folio,
                    total: Number(order.total),
                    payment_status: order.payment_status,
                    general_status: order.general_status,
                    created_at: order.created_at,
                    ...customerFields,
                    is_walk_in: order.customer ? (0, pos_sale_collection_mapper_1.isWalkInCustomer)(order.customer) : false,
                    seller_user: order.seller_user
                        ? {
                            id: order.seller_user.id,
                            first_name: order.seller_user.first_name,
                            last_name: order.seller_user.last_name,
                            pos_user_code: order.seller_user.pos_user_code ?? null,
                        }
                        : null,
                };
            }),
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }
    async getPosCollections(tenantId, filters) {
        if (filters.credit_scope === query_accounting_base_dto_1.PosCollectionCreditScope.PAID) {
            return this.getPaidCreditCollections(tenantId, filters);
        }
        const period = filters.period ?? query_accounting_base_dto_1.AccountingReportPeriod.MONTH;
        const { from: shiftFrom, to: shiftTo } = (0, unclosed_shift_alert_1.resolvePosCalendarRange)(period, filters.date_from, filters.date_to);
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const customerType = filters.customer_type ?? query_accounting_base_dto_1.PosCollectionCustomerType.ALL;
        const dateBasis = filters.date_basis ?? query_accounting_base_dto_1.PosCollectionDateBasis.SHIFT;
        const paymentMethod = filters.payment_method;
        const search = filters.search?.trim() || '';
        const periodShift = await this.dailyShiftRepo.findOne({
            where: {
                tenant_id: tenantId,
                billing_branch_id: filters.billing_branch_id,
                shift_date: (0, typeorm_2.Between)(shiftFrom, shiftTo),
            },
            relations: ['terminal_user'],
            order: { shift_date: 'DESC', created_at: 'DESC' },
        });
        const cobranzaTerminal = periodShift?.terminal_user ?? null;
        const summary = await this.aggregatePosCollections(tenantId, filters, shiftFrom, shiftTo, dateBasis, query_accounting_base_dto_1.PosCollectionCustomerType.ALL);
        const filtered = customerType === query_accounting_base_dto_1.PosCollectionCustomerType.ALL && !search && !paymentMethod
            ? summary
            : await this.aggregatePosCollections(tenantId, filters, shiftFrom, shiftTo, dateBasis, customerType, search, paymentMethod);
        const total = filtered.orders_collected;
        const collectionsQb = this.buildPosCollectionsQuery(tenantId, filters, shiftFrom, shiftTo, customerType, dateBasis);
        collectionsQb.orderBy('collection.created_at', 'DESC');
        if (!filters.credit_only) {
            collectionsQb.skip((page - 1) * limit).take(limit);
        }
        const collections = await collectionsQb.getMany();
        const orderIds = collections
            .map((collection) => collection.sales_order_id)
            .filter((id) => Boolean(id));
        const [stampedOrderIds, paymentDates, advanceByOrder, quotationFolios] = await Promise.all([
            this.getStampedInvoiceOrderIds(tenantId, orderIds),
            this.loadSalesOrderPaymentDates(tenantId, orderIds),
            this.loadOrderAdvanceDisplay(tenantId, orderIds),
            this.loadSourceQuotationFolios(tenantId, collections.map((collection) => collection.sales_order?.converted_from_quotation_id), collections.map((collection) => collection.sales_order?.id)),
        ]);
        let data = collections.map((collection) => this.mapPosCollectionRow(collection, stampedOrderIds, paymentDates, advanceByOrder, quotationFolios));
        let listTotal = total;
        let listAmount = filtered.amount_collected;
        let listSummary = {
            orders_collected: summary.orders_collected,
            amount_collected: summary.amount_collected,
            walk_in_count: summary.walk_in_count,
            invoiced_count: summary.invoiced_count,
            by_payment_method: summary.by_payment_method,
        };
        if (filters.credit_only) {
            const extras = await this.loadAdvanceCreditRows(tenantId, filters, shiftFrom, shiftTo, search);
            const extraOnly = extras.filter((row) => !orderIds.includes(row.id));
            const extraInvoiced = extraOnly.filter((row) => row.has_stamped_invoice);
            listSummary = {
                ...listSummary,
                orders_collected: listSummary.orders_collected + extraOnly.length,
                amount_collected: (0, advance_credit_util_1.roundAdvanceMoney)(listSummary.amount_collected +
                    extraOnly.reduce((sum, row) => sum + Number(row.total || 0), 0)),
                invoiced_count: listSummary.invoiced_count + extraInvoiced.length,
            };
            const pageExtras = customerType === query_accounting_base_dto_1.PosCollectionCustomerType.INVOICED ? extraInvoiced : extraOnly;
            const seen = new Set(data.map((row) => row.id));
            for (const extra of pageExtras) {
                if (!seen.has(extra.id)) {
                    data.push(extra);
                }
            }
            data.sort((a, b) => new Date(b.collected_at || b.created_at || 0).getTime() -
                new Date(a.collected_at || a.created_at || 0).getTime());
            listAmount = (0, advance_credit_util_1.roundAdvanceMoney)(listAmount + pageExtras.reduce((sum, row) => sum + Number(row.total || 0), 0));
            listTotal = data.length;
            data = data.slice((page - 1) * limit, page * limit);
        }
        return {
            terminal_user_id: cobranzaTerminal?.id ?? null,
            terminal_name: cobranzaTerminal
                ? this.buildUserName(cobranzaTerminal.first_name, cobranzaTerminal.last_name)
                : null,
            filters_applied: {
                billing_branch_id: filters.billing_branch_id,
                period,
                date_from: shiftFrom,
                date_to: shiftTo,
                date_basis: dateBasis,
                customer_type: customerType,
                payment_method: paymentMethod ?? null,
                search: search || null,
            },
            summary: listSummary,
            filtered_amount: listAmount,
            data,
            total: listTotal,
            page,
            limit,
            totalPages: Math.ceil(listTotal / limit) || 0,
        };
    }
    async exportPosCollectionsExcel(tenantId, filters) {
        if (filters.credit_scope === query_accounting_base_dto_1.PosCollectionCreditScope.PAID) {
            const { from: shiftFrom, to: shiftTo } = (0, unclosed_shift_alert_1.resolvePosCalendarRange)(filters.period ?? query_accounting_base_dto_1.AccountingReportPeriod.MONTH, filters.date_from, filters.date_to);
            const listed = await this.loadPaidCreditListing(tenantId, filters, shiftFrom, shiftTo);
            const mappedRows = listed
                .filter((item) => this.matchesPaidCreditFilters(item, filters))
                .map((item) => item.row);
            return this.buildPosCollectionsExcel(filters, shiftFrom, shiftTo, mappedRows);
        }
        const period = filters.period ?? query_accounting_base_dto_1.AccountingReportPeriod.MONTH;
        const { from: shiftFrom, to: shiftTo } = (0, unclosed_shift_alert_1.resolvePosCalendarRange)(period, filters.date_from, filters.date_to);
        const customerType = filters.customer_type ?? query_accounting_base_dto_1.PosCollectionCustomerType.ALL;
        const dateBasis = filters.date_basis ?? query_accounting_base_dto_1.PosCollectionDateBasis.SHIFT;
        const qb = this.buildPosCollectionsQuery(tenantId, filters, shiftFrom, shiftTo, customerType, dateBasis);
        qb.orderBy('collection.created_at', 'DESC');
        const collections = await qb.getMany();
        const orderIds = collections
            .map((collection) => collection.sales_order_id)
            .filter((id) => Boolean(id));
        const [stampedOrderIds, paymentDates, advanceByOrder, quotationFolios] = await Promise.all([
            this.getStampedInvoiceOrderIds(tenantId, orderIds),
            this.loadSalesOrderPaymentDates(tenantId, orderIds),
            this.loadOrderAdvanceDisplay(tenantId, orderIds),
            this.loadSourceQuotationFolios(tenantId, collections.map((collection) => collection.sales_order?.converted_from_quotation_id), collections.map((collection) => collection.sales_order?.id)),
        ]);
        let mappedRows = collections.map((collection) => this.mapPosCollectionRow(collection, stampedOrderIds, paymentDates, advanceByOrder, quotationFolios));
        if (filters.credit_only) {
            let extras = await this.loadAdvanceCreditRows(tenantId, filters, shiftFrom, shiftTo, filters.search?.trim() || '');
            if (customerType === query_accounting_base_dto_1.PosCollectionCustomerType.INVOICED) {
                extras = extras.filter((row) => row.has_stamped_invoice);
            }
            const seen = new Set(mappedRows.map((row) => row.id));
            mappedRows.push(...extras.filter((row) => !seen.has(row.id)));
        }
        return this.buildPosCollectionsExcel(filters, shiftFrom, shiftTo, mappedRows);
    }
    async buildPosCollectionsExcel(filters, shiftFrom, shiftTo, mappedRows) {
        const customerType = filters.customer_type ?? query_accounting_base_dto_1.PosCollectionCustomerType.ALL;
        const dateBasis = filters.date_basis ?? query_accounting_base_dto_1.PosCollectionDateBasis.SHIFT;
        const rows = mappedRows.map((mapped) => {
            const customerName = mapped.walk_in_name ||
                mapped.customer_display_name ||
                [mapped.customer_company_name, mapped.customer_person_name]
                    .filter(Boolean)
                    .join(' · ') ||
                'Público en General';
            return {
                folio: mapped.folio ?? '',
                source_quotation_folio: mapped.source_quotation_folio ?? '',
                sale_kind: this.excelSaleKindLabel(mapped.sale_kind),
                branch: mapped.billing_branch?.label ?? '',
                created_at: (0, excel_export_util_1.formatExportDateTime)(mapped.created_at),
                payment_date: formatCalendarExportDate(mapped.payment_date),
                collected_at: (0, excel_export_util_1.formatExportDateTime)(mapped.collected_at),
                shift_date: mapped.shift_date ?? '',
                customer: customerName,
                walk_in_rfc: mapped.walk_in_rfc ?? '',
                customer_type: mapped.has_stamped_invoice
                    ? 'Facturada'
                    : mapped.is_walk_in
                        ? 'Público en General'
                        : 'Cliente',
                seller: this.formatPosUserLabel(mapped.seller_user),
                cashier: this.formatPosUserLabel(mapped.collected_by_user),
                payment_method: this.excelPaymentMethodLabel(mapped),
                total: (0, excel_export_util_1.num)(mapped.total),
                advance_given: mapped.has_advance ? (0, excel_export_util_1.num)(mapped.advance_given) : null,
                payment_status: mapped.payment_status ?? '',
                for_shipping: mapped.for_shipping ? 'Sí' : 'No',
            };
        });
        const customerTypeLabel = customerType === query_accounting_base_dto_1.PosCollectionCustomerType.WALK_IN
            ? 'Público en General'
            : customerType === query_accounting_base_dto_1.PosCollectionCustomerType.INVOICED
                ? 'Facturadas'
                : 'Todas';
        const paymentMethodLabel = filters.payment_method
            ? POS_COLLECTION_PAYMENT_FILTER_LABELS[filters.payment_method]
            : '';
        const buffer = await (0, excel_export_util_1.buildStyledExcelBuffer)({
            sheetName: 'Cobranza POS',
            title: 'Cobranza POS — órdenes cobradas',
            subtitle: (0, excel_export_util_1.buildExportSubtitle)([
                `Periodo: ${filters.period ?? query_accounting_base_dto_1.AccountingReportPeriod.MONTH}`,
                `${shiftFrom} – ${shiftTo}`,
                dateBasis === query_accounting_base_dto_1.PosCollectionDateBasis.COLLECTED ? 'Por fecha de cobro' : 'Por fecha de corte',
                `Tipo: ${customerTypeLabel}`,
                paymentMethodLabel ? `Forma de pago: ${paymentMethodLabel}` : '',
                filters.credit_scope === query_accounting_base_dto_1.PosCollectionCreditScope.PAID
                    ? 'Crédito: solo abonos cobrados'
                    : '',
                filters.for_shipping ? 'Para envío' : '',
                filters.search?.trim() ? `Búsqueda: ${filters.search.trim()}` : '',
                `${rows.length} órdenes`,
            ]),
            columns: [
                { header: 'Folio', key: 'folio', width: 16 },
                { header: 'Cotización', key: 'source_quotation_folio', width: 16 },
                { header: 'Venta', key: 'sale_kind', width: 12 },
                { header: 'Sucursal', key: 'branch', width: 28 },
                { header: 'Fecha venta', key: 'created_at', width: 18, type: 'date' },
                { header: 'Fecha pago', key: 'payment_date', width: 14, type: 'date' },
                { header: 'Fecha cobro', key: 'collected_at', width: 18, type: 'date' },
                { header: 'Fecha corte', key: 'shift_date', width: 14, type: 'date' },
                { header: 'Cliente', key: 'customer', width: 28 },
                { header: 'RFC ticket', key: 'walk_in_rfc', width: 16 },
                { header: 'Tipo', key: 'customer_type', width: 18 },
                { header: 'Vendedor', key: 'seller', width: 22 },
                { header: 'Cajero', key: 'cashier', width: 22 },
                { header: 'Método de pago', key: 'payment_method', width: 28 },
                { header: 'Cobrado', key: 'total', width: 14, type: 'currency' },
                { header: 'Anticipo', key: 'advance_given', width: 14, type: 'currency' },
                { header: 'Estatus pago', key: 'payment_status', width: 14 },
                { header: 'Para envío', key: 'for_shipping', width: 14 },
            ],
            rows,
        });
        const day = (0, unclosed_shift_alert_1.getTodayDateString)();
        return { buffer, filename: `cobranza-pos-${day}.xlsx` };
    }
    async getPaidCreditCollections(tenantId, filters) {
        const period = filters.period ?? query_accounting_base_dto_1.AccountingReportPeriod.MONTH;
        const { from: shiftFrom, to: shiftTo } = (0, unclosed_shift_alert_1.resolvePosCalendarRange)(period, filters.date_from, filters.date_to);
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const customerType = filters.customer_type ?? query_accounting_base_dto_1.PosCollectionCustomerType.ALL;
        const dateBasis = filters.date_basis ?? query_accounting_base_dto_1.PosCollectionDateBasis.SHIFT;
        const listed = await this.loadPaidCreditListing(tenantId, filters, shiftFrom, shiftTo);
        const summary = (0, pos_collection_payment_totals_util_1.summarizePaidCreditRows)(listed.map((item) => item.meta));
        const filtered = listed.filter((item) => this.matchesPaidCreditFilters(item, filters));
        const listAmount = Number(filtered.reduce((sum, item) => sum + Number(item.row.total || 0), 0).toFixed(2));
        const data = filtered.slice((page - 1) * limit, page * limit).map((item) => item.row);
        return {
            terminal_user_id: null,
            terminal_name: null,
            filters_applied: {
                billing_branch_id: filters.billing_branch_id,
                period,
                date_from: shiftFrom,
                date_to: shiftTo,
                date_basis: dateBasis,
                customer_type: customerType,
                payment_method: filters.payment_method ?? null,
                search: filters.search?.trim() || null,
            },
            summary,
            filtered_amount: listAmount,
            data,
            total: filtered.length,
            page,
            limit,
            totalPages: Math.ceil(filtered.length / limit) || 0,
        };
    }
    async loadPaidCreditListing(tenantId, filters, periodFrom, periodTo) {
        const dateBasis = filters.date_basis ?? query_accounting_base_dto_1.PosCollectionDateBasis.SHIFT;
        const scopeFilters = {
            ...filters,
            credit_only: false,
            payment_method: undefined,
            search: undefined,
            customer_type: query_accounting_base_dto_1.PosCollectionCustomerType.ALL,
        };
        const collectionsQb = this.buildPosCollectionsQuery(tenantId, scopeFilters, periodFrom, periodTo, query_accounting_base_dto_1.PosCollectionCustomerType.ALL, dateBasis);
        collectionsQb.andWhere(`NOT (
      so.is_credit = 1
      OR collection.payment_method = 'credit'
      OR COALESCE(collection.amount_credit_mxn, 0) > 0
    )`);
        const collections = await collectionsQb.getMany();
        const payments = await this.salesOrderRepo.manager
            .getRepository(sales_order_payment_entity_1.SalesOrderPayment)
            .createQueryBuilder('payment')
            .innerJoinAndSelect('payment.sales_order', 'so')
            .innerJoinAndSelect('so.customer', 'customer')
            .leftJoinAndSelect('so.seller_user', 'seller_user')
            .leftJoinAndSelect('payment.creator', 'cashier')
            .leftJoinAndSelect('so.billing_branch', 'sale_branch')
            .leftJoinAndSelect('so.warehouse', 'warehouse')
            .leftJoinAndSelect('warehouse.billing_branch', 'warehouse_branch')
            .where('payment.tenant_id = :tenantId', { tenantId })
            .andWhere('so.is_credit = 1')
            .andWhere('so.general_status != :cancelled', { cancelled: 'Cancelada' })
            .andWhere('payment.payment_date >= :periodFrom', { periodFrom })
            .andWhere('payment.payment_date <= :periodTo', { periodTo })
            .andWhere(`EXISTS (
          SELECT 1 FROM pos_sale_collections col
          INNER JOIN pos_daily_shifts sh ON sh.id = col.pos_daily_shift_id
          WHERE col.sales_order_id = so.id
            AND col.tenant_id = :tenantId
            AND sh.billing_branch_id = :branchId
        )`, { branchId: filters.billing_branch_id })
            .getMany();
        const orderIds = [
            ...collections.map((collection) => collection.sales_order_id),
            ...payments.map((payment) => payment.sales_order_id),
        ].filter((id) => Boolean(id));
        const [stampedOrderIds, paymentDates, advanceByOrder, quotationFolios] = await Promise.all([
            this.getStampedInvoiceOrderIds(tenantId, orderIds),
            this.loadSalesOrderPaymentDates(tenantId, orderIds),
            this.loadOrderAdvanceDisplay(tenantId, orderIds),
            this.loadSourceQuotationFolios(tenantId, [
                ...collections.map((collection) => collection.sales_order?.converted_from_quotation_id),
                ...payments.map((payment) => payment.sales_order?.converted_from_quotation_id),
            ], [
                ...collections.map((collection) => collection.sales_order?.id),
                ...payments.map((payment) => payment.sales_order?.id),
            ]),
        ]);
        const listed = [];
        for (const collection of collections) {
            if ((0, pos_collection_payment_totals_util_1.isCreditChargeCollection)({
                isCredit: collection.sales_order?.is_credit,
                paymentMethod: collection.payment_method,
                amountCreditMxn: collection.amount_credit_mxn,
            })) {
                continue;
            }
            const row = this.mapPosCollectionRow(collection, stampedOrderIds, paymentDates, advanceByOrder, quotationFolios);
            const amounts = (0, pos_collection_payment_totals_util_1.collectionTenderAmounts)(collection);
            listed.push({
                row,
                meta: {
                    total: Number(row.total || 0),
                    isWalkIn: Boolean(row.is_walk_in),
                    invoiced: Boolean(row.has_stamped_invoice),
                    isCreditPayment: false,
                    forShipping: Boolean(row.for_shipping),
                    amounts,
                },
            });
        }
        for (const payment of payments) {
            const order = payment.sales_order;
            if (!order)
                continue;
            const amountMxn = (0, pos_collection_payment_totals_util_1.creditPaymentAmountMxn)({
                amount: payment.amount,
                currency: payment.currency,
                exchangeRate: order.exchange_rate,
            });
            if (amountMxn <= 0.009)
                continue;
            const method = String(payment.payment_method || '');
            const amounts = { cash: 0, transfer: 0, card: 0, check: 0 };
            if (method === 'cash' || method === 'transfer' || method === 'card' || method === 'check') {
                amounts[method] = amountMxn;
            }
            const customerFields = this.buildCustomerFields(order.customer);
            const advance = advanceByOrder.get(order.id);
            const paymentDay = this.paymentCalendarDay(payment.payment_date);
            const label = method in sales_order_payment_display_util_1.SALES_ORDER_PAYMENT_METHOD_LABELS
                ? sales_order_payment_display_util_1.SALES_ORDER_PAYMENT_METHOD_LABELS[method]
                : method || null;
            listed.push({
                row: {
                    id: payment.id,
                    sales_order_id: order.id,
                    document_kind: 'sales_order',
                    collection_id: null,
                    folio: order.folio ?? null,
                    total: amountMxn,
                    has_advance: advance?.hasAdvance ?? false,
                    advance_given: advance?.advanceGiven ?? 0,
                    amount_pending: advance?.amountPending ?? 0,
                    payment_status: order.payment_status ?? null,
                    general_status: order.general_status ?? null,
                    created_at: order.created_at ?? null,
                    payment_date: paymentDay,
                    collected_at: payment.created_at,
                    shift_date: null,
                    billing_branch: this.mapCollectionBranch(order.billing_branch ?? order.warehouse?.billing_branch),
                    payment_method: method || null,
                    payment_method_label: label ?? '',
                    payment_breakdown_label: label,
                    has_stamped_invoice: stampedOrderIds.has(order.id),
                    walk_in_name: order.walk_in_name ?? null,
                    walk_in_rfc: order.walk_in_rfc ?? null,
                    for_shipping: this.isForShippingFlag(order.for_shipping),
                    ...customerFields,
                    is_walk_in: order.customer ? (0, pos_sale_collection_mapper_1.isWalkInCustomer)(order.customer) : false,
                    is_credit_payment: true,
                    sale_kind: 'credit',
                    seller_user: order.seller_user
                        ? {
                            id: order.seller_user.id,
                            first_name: order.seller_user.first_name,
                            last_name: order.seller_user.last_name,
                            pos_user_code: order.seller_user.pos_user_code ?? null,
                        }
                        : null,
                    collected_by_user: payment.creator
                        ? {
                            id: payment.creator.id,
                            first_name: payment.creator.first_name,
                            last_name: payment.creator.last_name,
                            pos_user_code: payment.creator.pos_user_code ?? null,
                        }
                        : null,
                    source_quotation_folio: this.sourceQuotationFolio(order, quotationFolios),
                },
                meta: {
                    total: amountMxn,
                    isWalkIn: order.customer ? (0, pos_sale_collection_mapper_1.isWalkInCustomer)(order.customer) : false,
                    invoiced: stampedOrderIds.has(order.id),
                    isCreditPayment: true,
                    forShipping: this.isForShippingFlag(order.for_shipping),
                    amounts,
                },
            });
        }
        listed.sort((a, b) => new Date(b.row.collected_at || b.row.created_at || 0).getTime() -
            new Date(a.row.collected_at || a.row.created_at || 0).getTime());
        return listed;
    }
    matchesPaidCreditFilters(item, filters) {
        const customerType = filters.customer_type ?? query_accounting_base_dto_1.PosCollectionCustomerType.ALL;
        if (customerType === query_accounting_base_dto_1.PosCollectionCustomerType.WALK_IN &&
            !(item.row.is_walk_in && !item.row.has_stamped_invoice)) {
            return false;
        }
        if (customerType === query_accounting_base_dto_1.PosCollectionCustomerType.INVOICED && !item.row.has_stamped_invoice) {
            return false;
        }
        if (filters.for_shipping && !item.row.for_shipping) {
            return false;
        }
        const term = filters.search?.trim().toLowerCase();
        if (term) {
            const haystack = [
                item.row.folio,
                item.row.customer_company_name,
                item.row.customer_person_name,
                item.row.customer_display_name,
                item.row.walk_in_name,
                item.row.walk_in_rfc,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            if (!haystack.includes(term))
                return false;
        }
        const method = filters.payment_method;
        if (!method)
            return true;
        if (method === query_accounting_base_dto_1.PosCollectionPaymentMethodFilter.CREDIT)
            return item.meta.isCreditPayment;
        return Number(item.meta.amounts[method] || 0) > 0.009;
    }
    paymentCalendarDay(value) {
        if (!value)
            return null;
        if (typeof value === 'string') {
            const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
            return match ? match[1] : null;
        }
        if (Number.isNaN(value.getTime()))
            return null;
        return value.toISOString().slice(0, 10);
    }
    async getPosDailyShifts(tenantId, filters) {
        const period = filters.period ?? query_accounting_base_dto_1.AccountingReportPeriod.MONTH;
        const { from: shiftFrom, to: shiftTo } = (0, unclosed_shift_alert_1.resolvePosCalendarRange)(period, filters.date_from, filters.date_to);
        const shifts = await this.dailyShiftRepo
            .createQueryBuilder('shift')
            .leftJoinAndSelect('shift.terminal_user', 'terminal_user')
            .leftJoinAndSelect('shift.billing_branch', 'billing_branch')
            .leftJoinAndSelect('shift.partial_shifts', 'partial')
            .leftJoinAndSelect('partial.performed_by_user', 'performed_by')
            .where('shift.tenant_id = :tenantId', { tenantId })
            .andWhere('shift.billing_branch_id = :branchId', {
            branchId: filters.billing_branch_id,
        })
            .andWhere('shift.shift_date >= :shiftFrom', { shiftFrom })
            .andWhere('shift.shift_date <= :shiftTo', { shiftTo })
            .orderBy('shift.shift_date', 'DESC')
            .addOrderBy('shift.created_at', 'DESC')
            .addOrderBy('partial.partial_number', 'ASC')
            .getMany();
        const data = shifts.map((shift) => {
            const partials = shift.partial_shifts ?? [];
            const removedTotalMxn = partials.reduce((sum, partial) => sum + Number(partial.removed_total_mxn || 0), 0);
            return {
                id: shift.id,
                shift_date: (0, unclosed_shift_alert_1.toDateOnlyString)(shift.shift_date),
                status: shift.status,
                is_previous_day: shift.status === pos_daily_shift_status_enum_1.PosDailyShiftStatus.OPEN &&
                    (0, unclosed_shift_alert_1.isPreviousDayOpenShift)(shift.shift_date),
                opening_cash_mxn: Number(shift.opening_cash_mxn),
                opening_cash_usd: Number(shift.opening_cash_usd),
                terminal_user: shift.terminal_user
                    ? {
                        id: shift.terminal_user.id,
                        first_name: shift.terminal_user.first_name,
                        last_name: shift.terminal_user.last_name,
                        pos_user_type: shift.terminal_user.pos_user_type,
                    }
                    : null,
                terminal_name: shift.terminal_user
                    ? this.buildUserName(shift.terminal_user.first_name, shift.terminal_user.last_name)
                    : null,
                billing_branch: shift.billing_branch
                    ? {
                        id: shift.billing_branch.id,
                        code: shift.billing_branch.code,
                        display_name: [shift.billing_branch.code, shift.billing_branch.city]
                            .filter(Boolean)
                            .join(' — '),
                    }
                    : null,
                partial_shifts_count: partials.length,
                removed_total_mxn: Number(removedTotalMxn.toFixed(2)),
                partial_shifts: partials.map((partial) => ({
                    id: partial.id,
                    partial_number: partial.partial_number,
                    removed_total_mxn: Number(partial.removed_total_mxn || 0),
                    removed_total_usd: Number(partial.removed_total_usd || 0),
                    created_at: partial.created_at,
                    notes: partial.notes,
                    performed_by_user: partial.performed_by_user
                        ? {
                            id: partial.performed_by_user.id,
                            first_name: partial.performed_by_user.first_name,
                            last_name: partial.performed_by_user.last_name,
                        }
                        : null,
                })),
            };
        });
        return {
            filters_applied: {
                billing_branch_id: filters.billing_branch_id,
                period,
                date_from: shiftFrom,
                date_to: shiftTo,
            },
            data,
            total: data.length,
        };
    }
    getPosDailyShiftDetail(tenantId, dailyShiftId) {
        return this.posShiftsService.findDailyShiftById(dailyShiftId, tenantId);
    }
    async getAccountsPayable(tenantId, filters) {
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const currency = filters.currency ?? query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL;
        const range = this.payablePeriodRange(filters);
        const rows = (0, accounts_payable_currency_util_1.sortPayableVendors)((0, accounts_payable_currency_util_1.filterPayableVendors)(await this.collectAccountsPayableVendors(tenantId, filters.search, range, filters.fiscal_configuration_id), currency), currency);
        const dailyRate = await this.resolvePayableExchangeRate(tenantId);
        const rated = (0, accounts_payable_currency_util_1.applyPayableExchangeRate)(rows, currency, dailyRate.exchange_rate);
        const total = rated.length;
        const paginated = rated.slice((page - 1) * limit, page * limit);
        return {
            summary: (0, accounts_payable_currency_util_1.summarizePayableWithRate)(rows, currency, dailyRate.exchange_rate, dailyRate.exchange_rate_date),
            data: paginated,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 0,
        };
    }
    async exportAccountsPayableExcel(tenantId, filters) {
        const currency = filters.currency ?? query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL;
        const range = this.payablePeriodRange(filters);
        const rows = await this.collectAccountsPayableVendors(tenantId, filters.search, range, filters.fiscal_configuration_id);
        const dailyRate = await this.resolvePayableExchangeRate(tenantId);
        const searchLabel = [
            range ? `${range.from} – ${range.to}` : '',
            filters.search?.trim() ? `Búsqueda: ${filters.search.trim()}` : '',
        ]
            .filter(Boolean)
            .join(' · ');
        const detail = currency === query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL
            ? await this.collectPayableDetailLines(tenantId, filters.search, range, filters.fiscal_configuration_id)
            : [];
        const buffer = await (0, excel_export_util_1.buildStyledExcelWorkbook)(this.payableExcelSheets(rows, currency, searchLabel, dailyRate, detail));
        const day = (0, unclosed_shift_alert_1.getTodayDateString)();
        const suffix = currency === query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL ? '' : `-${currency}`;
        return { buffer, filename: `cuentas-por-pagar${suffix}-${day}.xlsx` };
    }
    async getAccountsPayableDetail(tenantId, vendorId, filters) {
        const orders = await this.purchaseOrderRepo.find({
            where: {
                tenant_id: tenantId,
                vendor_id: vendorId,
                payment_status: 'Pendiente',
                ...(filters?.fiscal_configuration_id
                    ? { fiscal_configuration_id: filters.fiscal_configuration_id }
                    : {}),
            },
            relations: ['vendor', 'payments'],
            order: { created_at: 'DESC' },
        });
        const range = filters ? this.payablePeriodRange(filters) : null;
        const pendingOrders = orders
            .filter((po) => po.general_status !== 'Cancelada')
            .filter((po) => !range || (0, accounts_payable_currency_util_1.isWithinPayablePeriod)(po.created_at, range.from, range.to))
            .map((po) => {
            const summary = this.buildPurchaseOrderPaymentSummary(po);
            return {
                id: po.id,
                folio: po.folio,
                general_status: po.general_status,
                payment_status: po.payment_status,
                payment_currency: po.payment_currency,
                expected_delivery_date: po.expected_delivery_date,
                amount_pending: summary.amount_pending,
                amount_paid: summary.amount_paid,
                total: summary.amount_paid + summary.amount_pending,
                created_at: po.created_at,
            };
        })
            .filter((po) => po.amount_pending > 0);
        const vendor = orders[0]?.vendor ?? await this.vendorRepo.findOne({
            where: { id: vendorId, tenant_id: tenantId },
        });
        if (!vendor) {
            throw new common_1.NotFoundException('Proveedor no encontrado');
        }
        const credit = await this.vendorCreditLedger.balancesForVendor(tenantId, vendorId, filters?.fiscal_configuration_id);
        return {
            vendor: {
                id: vendor.id,
                name: (0, vendor_profile_util_1.vendorCompanyName)(vendor),
                razon_social: vendor.razon_social,
                company_name: vendor.company_name,
                credit_limit: vendor.credit_limit ? Number(vendor.credit_limit) : null,
            },
            credit_balance_mxn: credit.mxn,
            credit_balance_usd: credit.usd,
            orders: pendingOrders,
        };
    }
    async getAccountsReceivable(tenantId, filters) {
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const currency = filters.currency ?? query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL;
        const rows = (0, accounts_receivable_currency_util_1.sortReceivableAccounts)((0, accounts_receivable_currency_util_1.filterReceivableAccounts)(await this.collectAccountsReceivable(tenantId, filters), currency), currency);
        const dailyRate = await this.resolvePayableExchangeRate(tenantId);
        const rated = (0, accounts_receivable_currency_util_1.applyReceivableExchangeRate)(rows, currency, dailyRate.exchange_rate);
        const total = rated.length;
        const paginated = rated.slice((page - 1) * limit, page * limit);
        return {
            summary: (0, accounts_receivable_currency_util_1.summarizeReceivableAccounts)(rows, currency, dailyRate.exchange_rate, dailyRate.exchange_rate_date),
            data: paginated,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 0,
        };
    }
    async exportAccountsReceivableExcel(tenantId, filters) {
        const currency = filters.currency ?? query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL;
        const rows = await this.collectAccountsReceivable(tenantId, filters);
        const dailyRate = await this.resolvePayableExchangeRate(tenantId);
        const searchLabel = filters.search?.trim() ? `Búsqueda: ${filters.search.trim()}` : '';
        const detail = currency === query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL
            ? await this.collectReceivableDetailLines(tenantId, filters)
            : [];
        const buffer = await (0, excel_export_util_1.buildStyledExcelWorkbook)(this.receivableExcelSheets(rows, currency, searchLabel, dailyRate, detail));
        const day = (0, unclosed_shift_alert_1.getTodayDateString)();
        const suffix = currency === query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL ? '' : `-${currency}`;
        return { buffer, filename: `cuentas-por-cobrar${suffix}-${day}.xlsx` };
    }
    async getAccountsReceivableDetail(tenantId, razonSocial, fiscalConfigurationId) {
        const decodedRazonSocial = decodeURIComponent(razonSocial);
        const qb = this.salesOrderRepo
            .createQueryBuilder('so')
            .leftJoinAndSelect('so.customer', 'customer')
            .leftJoinAndSelect('so.seller_user', 'seller_user')
            .innerJoin('so.warehouse', 'warehouse')
            .where('so.tenant_id = :tenantId', { tenantId })
            .andWhere('so.payment_status = :pending', { pending: 'Pendiente' })
            .andWhere('so.general_status NOT IN (:...excluded)', {
            excluded: ['Cancelada', 'En cola'],
        })
            .andWhere(RECEIVABLE_CREDIT_CUSTOMER_SQL);
        if (fiscalConfigurationId) {
            qb.andWhere('so.fiscal_configuration_id = :fiscalConfigurationId', {
                fiscalConfigurationId,
            });
        }
        const orders = await qb.orderBy('so.created_at', 'DESC').getMany();
        const matchingOrders = orders.filter((order) => this.receivableRazonSocial(order) === decodedRazonSocial);
        if (!matchingOrders.length) {
            throw new common_1.NotFoundException('No hay órdenes pendientes para esta razón social');
        }
        const mxnOrders = matchingOrders.filter((order) => (0, accounts_payable_currency_util_1.normalizePayableCurrency)(order.currency) === 'MXN');
        const usdOrders = matchingOrders.filter((order) => (0, accounts_payable_currency_util_1.normalizePayableCurrency)(order.currency) === 'USD');
        const sumTotal = (list) => Number(list.reduce((sum, order) => sum + Number(order.total || 0), 0).toFixed(2));
        return {
            razon_social: decodedRazonSocial,
            fiscal_rfc: matchingOrders[0].customer?.fiscal_rfc ?? null,
            pending_order_count: matchingOrders.length,
            pending_order_count_mxn: mxnOrders.length,
            pending_order_count_usd: usdOrders.length,
            amount_pending: sumTotal(mxnOrders),
            amount_pending_mxn: sumTotal(mxnOrders),
            amount_pending_usd: sumTotal(usdOrders),
            orders: matchingOrders.map((order) => ({
                id: order.id,
                folio: order.folio,
                currency: (0, accounts_payable_currency_util_1.normalizePayableCurrency)(order.currency),
                total: Number(order.total),
                payment_status: order.payment_status,
                general_status: order.general_status,
                expected_delivery_date: order.expected_delivery_date,
                created_at: order.created_at,
                customer_display_name: order.customer?.company_name
                    ?? [order.customer?.name, order.customer?.lastname].filter(Boolean).join(' ').trim()
                    ?? null,
                seller_user: order.seller_user
                    ? {
                        id: order.seller_user.id,
                        first_name: order.seller_user.first_name,
                        last_name: order.seller_user.last_name,
                        pos_user_code: order.seller_user.pos_user_code ?? null,
                    }
                    : null,
            })),
        };
    }
    async collectAccountsReceivable(tenantId, filters) {
        const qb = this.salesOrderRepo
            .createQueryBuilder('so')
            .innerJoinAndSelect('so.customer', 'customer')
            .innerJoin('so.warehouse', 'warehouse')
            .where('so.tenant_id = :tenantId', { tenantId })
            .andWhere('so.payment_status = :pending', { pending: 'Pendiente' })
            .andWhere('so.general_status NOT IN (:...excluded)', {
            excluded: ['Cancelada', 'En cola'],
        })
            .andWhere('(customer.fiscal_razon_social IS NULL OR customer.fiscal_razon_social != :walkInFiscal)', { walkInFiscal: WALK_IN_FISCAL_NAME })
            .andWhere('customer.name != :walkInName', { walkInName: WALK_IN_DISPLAY_NAME })
            .andWhere(RECEIVABLE_CREDIT_CUSTOMER_SQL);
        if (filters.fiscal_configuration_id) {
            qb.andWhere('so.fiscal_configuration_id = :fiscalConfigurationId', {
                fiscalConfigurationId: filters.fiscal_configuration_id,
            });
        }
        const orders = await qb.getMany();
        const appliedByOrder = await this.creditNoteAppliedByOrder(tenantId, orders);
        const term = filters.search?.trim().toLowerCase();
        const inputs = [];
        for (const order of orders) {
            const gross = Number(order.total || 0);
            const amountPending = (0, credit_note_util_1.roundCreditMoney)(Math.max(0, gross - (appliedByOrder.get(order.id) ?? 0)));
            if (amountPending <= 0)
                continue;
            const razonSocial = this.receivableRazonSocial(order);
            const fiscalRfc = order.customer?.fiscal_rfc ?? null;
            if (term) {
                const matches = razonSocial.toLowerCase().includes(term) ||
                    (fiscalRfc ?? '').toLowerCase().includes(term);
                if (!matches)
                    continue;
            }
            inputs.push({
                razon_social: razonSocial,
                fiscal_rfc: fiscalRfc,
                customer_id: order.customer?.id ?? null,
                currency: order.currency,
                amount_pending: amountPending,
            });
        }
        return (0, accounts_receivable_currency_util_1.aggregateReceivableAccounts)(inputs);
    }
    async creditNoteAppliedByOrder(tenantId, orders) {
        const applied = new Map();
        if (!orders.length)
            return applied;
        const ids = orders.map((order) => order.id);
        const placeholders = ids.map(() => '?').join(',');
        const payments = await this.salesOrderRepo.manager.query(`
        SELECT sales_order_id, COALESCE(SUM(amount), 0) AS paid
        FROM inv_s_sales_order_payments
        WHERE tenant_id = ? AND sales_order_id IN (${placeholders})
        GROUP BY sales_order_id
        `, [tenantId, ...ids]);
        const invoices = await this.electronicInvoiceRepo.find({
            where: {
                tenant_id: tenantId,
                source_module: 'sales_orders',
                source_id: (0, typeorm_2.In)(ids),
                invoice_role: 'credit_note',
            },
        });
        const paidByOrder = new Map(payments.map((row) => [row.sales_order_id, Number(row.paid || 0)]));
        const notesByOrder = new Map();
        for (const invoice of invoices) {
            if (!(0, credit_note_util_1.isInvoiceVigente)(invoice))
                continue;
            notesByOrder.set(invoice.source_id, (0, credit_note_util_1.roundCreditMoney)((notesByOrder.get(invoice.source_id) ?? 0) + Number(invoice.total || 0)));
        }
        for (const order of orders) {
            const effect = (0, credit_note_util_1.splitCreditNoteEffect)({
                orderTotal: Number(order.total || 0),
                amountPaid: paidByOrder.get(order.id) ?? 0,
                creditNotesTotal: notesByOrder.get(order.id) ?? 0,
            });
            applied.set(order.id, effect.appliedToPending);
        }
        return applied;
    }
    receivableRazonSocial(order) {
        const customer = order.customer;
        return (order.fiscal_razon_social?.trim() ||
            customer?.fiscal_razon_social?.trim() ||
            customer?.company_name?.trim() ||
            [customer?.name, customer?.lastname].filter(Boolean).join(' ').trim() ||
            'Sin razón social');
    }
    receivableExcelSheets(rows, currency, searchLabel, dailyRate, detail = []) {
        const banner = this.payableRateBanner(dailyRate);
        const sheets = [];
        if (currency === query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL) {
            sheets.push(this.receivableAmbosSheet(rows, searchLabel, dailyRate, banner));
            sheets.push(this.ambosDetailSheet('Cuentas por cobrar', 'Por cobrar', detail, searchLabel, banner));
        }
        const views = currency === query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL
            ? [query_accounting_base_dto_1.AccountsPayableCurrencyView.MXN, query_accounting_base_dto_1.AccountsPayableCurrencyView.USD]
            : [currency];
        for (const view of views) {
            const isUsd = view === query_accounting_base_dto_1.AccountsPayableCurrencyView.USD;
            const list = (0, accounts_receivable_currency_util_1.sortReceivableAccounts)((0, accounts_receivable_currency_util_1.filterReceivableAccounts)(rows, view), view);
            sheets.push({
                sheetName: isUsd ? 'Dólares USD' : 'Pesos MXN',
                title: isUsd ? 'Cuentas por cobrar — dólares' : 'Cuentas por cobrar — pesos',
                banner,
                subtitle: (0, excel_export_util_1.buildExportSubtitle)([
                    isUsd ? 'Montos en USD' : 'Montos en MXN',
                    searchLabel,
                    `${list.length} cuentas`,
                ]),
                headerColor: isUsd ? 'FF047857' : 'FF1D4ED8',
                titleColor: isUsd ? 'FF065F46' : 'FF1E3A8A',
                columns: [
                    { header: 'Razón social', key: 'razon_social', width: 36 },
                    { header: 'RFC', key: 'fiscal_rfc', width: 18 },
                    { header: 'Órdenes', key: 'pending_orders', width: 14, type: 'integer' },
                    { header: 'Monto por cobrar', key: 'amount_pending', width: 18, type: 'currency' },
                    { header: 'Total en pesos', key: 'amount_total_mxn', width: 18, type: 'currency' },
                ],
                rows: list.map((row) => ({
                    razon_social: row.razon_social,
                    fiscal_rfc: row.fiscal_rfc ?? '',
                    pending_orders: isUsd ? row.pending_order_count_usd : row.pending_order_count_mxn,
                    amount_pending: isUsd ? row.amount_pending_usd : row.amount_pending_mxn,
                    amount_total_mxn: (0, accounts_payable_currency_util_1.payableTotalInMxn)(isUsd ? 0 : row.amount_pending_mxn, isUsd ? row.amount_pending_usd : 0, dailyRate.exchange_rate),
                })),
            });
        }
        return sheets;
    }
    receivableAmbosSheet(rows, searchLabel, dailyRate, banner) {
        const list = (0, accounts_receivable_currency_util_1.sortReceivableAccounts)((0, accounts_receivable_currency_util_1.filterReceivableAccounts)(rows, query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL), query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL);
        const data = list.map((row) => ({
            razon_social: row.razon_social,
            fiscal_rfc: row.fiscal_rfc ?? '',
            orders_mxn: row.pending_order_count_mxn,
            amount_mxn: row.amount_pending_mxn,
            orders_usd: row.pending_order_count_usd,
            amount_usd: row.amount_pending_usd,
            amount_total_mxn: (0, accounts_payable_currency_util_1.payableTotalInMxn)(row.amount_pending_mxn, row.amount_pending_usd, dailyRate.exchange_rate),
        }));
        const totalMxn = roundPayableMoney(data.reduce((sum, row) => sum + row.amount_mxn, 0));
        const totalUsd = roundPayableMoney(data.reduce((sum, row) => sum + row.amount_usd, 0));
        return {
            sheetName: 'Ambos',
            title: 'Cuentas por cobrar — ambos',
            banner,
            subtitle: (0, excel_export_util_1.buildExportSubtitle)([
                'Pesos + dólares × tipo de cambio del sistema',
                searchLabel,
                `${list.length} cuentas`,
            ]),
            headerColor: 'FF4338CA',
            titleColor: 'FF312E81',
            columns: [
                { header: 'Razón social', key: 'razon_social', width: 36 },
                { header: 'RFC', key: 'fiscal_rfc', width: 18 },
                { header: 'Órdenes pesos', key: 'orders_mxn', width: 16, type: 'integer' },
                { header: 'Por cobrar en pesos', key: 'amount_mxn', width: 20, type: 'currency' },
                { header: 'Órdenes dólares', key: 'orders_usd', width: 16, type: 'integer' },
                { header: 'Por cobrar en dólares', key: 'amount_usd', width: 22, type: 'currency' },
                { header: 'Total en pesos', key: 'amount_total_mxn', width: 20, type: 'currency' },
            ],
            rows: [
                ...data,
                {
                    razon_social: 'Total',
                    fiscal_rfc: '',
                    orders_mxn: data.reduce((sum, row) => sum + row.orders_mxn, 0),
                    amount_mxn: totalMxn,
                    orders_usd: data.reduce((sum, row) => sum + row.orders_usd, 0),
                    amount_usd: totalUsd,
                    amount_total_mxn: (0, accounts_payable_currency_util_1.payableTotalInMxn)(totalMxn, totalUsd, dailyRate.exchange_rate),
                },
            ],
        };
    }
    async collectReceivableDetailLines(tenantId, filters) {
        const qb = this.salesOrderRepo
            .createQueryBuilder('so')
            .innerJoinAndSelect('so.customer', 'customer')
            .innerJoin('so.warehouse', 'warehouse')
            .where('so.tenant_id = :tenantId', { tenantId })
            .andWhere('so.payment_status = :pending', { pending: 'Pendiente' })
            .andWhere('so.general_status NOT IN (:...excluded)', {
            excluded: ['Cancelada', 'En cola'],
        })
            .andWhere('(customer.fiscal_razon_social IS NULL OR customer.fiscal_razon_social != :walkInFiscal)', { walkInFiscal: WALK_IN_FISCAL_NAME })
            .andWhere('customer.name != :walkInName', { walkInName: WALK_IN_DISPLAY_NAME })
            .andWhere(RECEIVABLE_CREDIT_CUSTOMER_SQL);
        if (filters.fiscal_configuration_id) {
            qb.andWhere('so.fiscal_configuration_id = :fiscalConfigurationId', {
                fiscalConfigurationId: filters.fiscal_configuration_id,
            });
        }
        const orders = await qb.getMany();
        const term = filters.search?.trim().toLowerCase();
        const pending = orders.filter((order) => {
            if (Number(order.total || 0) <= 0)
                return false;
            if (!term)
                return true;
            const razonSocial = this.receivableRazonSocial(order);
            const fiscalRfc = order.customer?.fiscal_rfc ?? '';
            return (razonSocial.toLowerCase().includes(term) || fiscalRfc.toLowerCase().includes(term));
        });
        const orderIds = pending.map((order) => order.id);
        const [invoices, payments] = await Promise.all([
            this.loadStampedInvoiceLabels(tenantId, orderIds),
            this.loadSalesPaymentLabels(orderIds),
        ]);
        return sortCurrencyDetailLines(pending.map((order) => {
            const methods = payments.get(order.id) ?? [];
            const dated = toDetailDate(order.created_at);
            return {
                razon_social: this.receivableRazonSocial(order),
                date: dated.display,
                sort_date: dated.sort,
                folio: order.folio?.trim() || '',
                invoice: invoices.get(order.id) || 'Sin factura',
                payment_type: methods.length ? methods.join(' + ') : order.is_credit ? 'Crédito' : 'Pendiente',
                currency: (0, accounts_payable_currency_util_1.normalizePayableCurrency)(order.currency),
                amount: Number(Number(order.total || 0).toFixed(2)),
            };
        }));
    }
    async loadStampedInvoiceLabels(tenantId, orderIds) {
        const labels = new Map();
        for (const ids of chunkIds(orderIds, 500)) {
            const invoices = await this.electronicInvoiceRepo
                .createQueryBuilder('ei')
                .select(['ei.id', 'ei.source_id', 'ei.series', 'ei.folio', 'ei.uuid'])
                .where('ei.tenant_id = :tenantId', { tenantId })
                .andWhere('ei.source_module = :module', { module: 'sales_orders' })
                .andWhere('ei.source_id IN (:...ids)', { ids })
                .andWhere('ei.stamp_status IN (:...statuses)', {
                statuses: ['stamped', 'cancel_pending'],
            })
                .getMany();
            for (const invoice of invoices) {
                const label = [invoice.series, invoice.folio].map((part) => part?.trim()).filter(Boolean).join('-') ||
                    invoice.uuid?.trim() ||
                    '';
                if (!label)
                    continue;
                const list = labels.get(invoice.source_id) ?? [];
                if (!list.includes(label))
                    list.push(label);
                labels.set(invoice.source_id, list);
            }
        }
        return new Map([...labels.entries()].map(([id, list]) => [id, list.join(', ')]));
    }
    async loadSalesPaymentLabels(orderIds) {
        const labels = new Map();
        for (const ids of chunkIds(orderIds, 500)) {
            const payments = await this.salesOrderRepo.manager
                .getRepository(sales_order_payment_entity_1.SalesOrderPayment)
                .createQueryBuilder('payment')
                .select(['payment.id', 'payment.sales_order_id', 'payment.payment_method'])
                .where('payment.sales_order_id IN (:...ids)', { ids })
                .getMany();
            for (const payment of payments) {
                const label = sales_order_payment_display_util_1.SALES_ORDER_PAYMENT_METHOD_LABELS[payment.payment_method] ?? payment.payment_method;
                const list = labels.get(payment.sales_order_id) ?? [];
                if (label && !list.includes(label))
                    list.push(label);
                labels.set(payment.sales_order_id, list);
            }
        }
        return labels;
    }
    isForShippingFlag(value) {
        if (value === true || value === 1 || value === '1')
            return true;
        if (Buffer.isBuffer(value))
            return value.length > 0 && value[0] === 1;
        return false;
    }
    posBranchSql() {
        return '(so.billing_branch_id = :branchId OR warehouse.billing_branch_id = :branchId)';
    }
    async loadPosEnteredOrders(tenantId, branchId, shiftFrom, shiftTo) {
        const rows = await this.salesOrderRepo
            .createQueryBuilder('so')
            .leftJoin('so.terminal_user', 'terminal_user')
            .leftJoin('so.customer', 'customer')
            .leftJoin('so.warehouse', 'warehouse')
            .leftJoin('pos_sale_collections', 'collection', 'collection.sales_order_id = so.id')
            .leftJoin('fiscal_configurations', 'fc', 'fc.id = so.fiscal_configuration_id')
            .select('so.id', 'id')
            .addSelect('so.folio', 'folio')
            .addSelect('so.created_at', 'created_at')
            .addSelect('so.total', 'total')
            .addSelect('so.payment_status', 'payment_status')
            .addSelect('so.for_shipping', 'for_shipping')
            .addSelect('terminal_user.first_name', 'terminal_first_name')
            .addSelect('terminal_user.last_name', 'terminal_last_name')
            .addSelect('customer.company_name', 'customer_company_name')
            .addSelect('customer.name', 'customer_name')
            .addSelect('customer.lastname', 'customer_lastname')
            .addSelect('customer.fiscal_razon_social', 'customer_fiscal')
            .addSelect('so.sales_order_type', 'sales_order_type')
            .addSelect('COALESCE(collection.order_total_mxn, 0)', 'amount_collected')
            .addSelect('collection.created_at', 'collected_at')
            .where('so.tenant_id = :tenantId', { tenantId })
            .andWhere(this.posBranchSql(), { branchId })
            .andWhere('so.sales_order_type IN (:...orderTypes)', { orderTypes: ['POS', 'MANUAL'] })
            .andWhere(`(so.sales_order_type = 'POS' OR COALESCE(fc.manual_orders_to_caja, 1) = 1 OR collection.id IS NOT NULL)`)
            .andWhere('so.general_status != :cancelled', { cancelled: 'Cancelada' })
            .andWhere(`(
          (
            ${(0, unclosed_shift_alert_1.posCalendarDateSql)('so.created_at')} >= :shiftFrom
            AND ${(0, unclosed_shift_alert_1.posCalendarDateSql)('so.created_at')} <= :shiftTo
          )
          OR EXISTS (
            SELECT 1 FROM pos_sale_collections col
            INNER JOIN pos_daily_shifts sh ON sh.id = col.pos_daily_shift_id
            WHERE col.sales_order_id = so.id
              AND sh.billing_branch_id = :branchId
              AND sh.shift_date >= :shiftFrom
              AND sh.shift_date <= :shiftTo
          )
        )`, { shiftFrom, shiftTo, branchId })
            .orderBy('so.created_at', 'DESC')
            .getRawMany();
        const orderIds = rows.map((row) => row.id);
        const advanceByOrder = await this.loadOrderAdvanceDisplay(tenantId, orderIds);
        const invoiceByOrder = await this.loadLatestSaleInvoiceIds(tenantId, orderIds);
        return rows.map((row) => {
            const customerFields = this.buildCustomerFields({
                company_name: row.customer_company_name,
                name: row.customer_name,
                lastname: row.customer_lastname,
                fiscal_razon_social: row.customer_fiscal,
            });
            const createdAt = row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? '');
            const advance = advanceByOrder.get(row.id);
            return {
                id: row.id,
                folio: row.folio,
                created_at: createdAt,
                total: Number(row.total || 0),
                payment_status: row.payment_status,
                has_advance: advance?.hasAdvance ?? false,
                advance_given: advance?.advanceGiven ?? 0,
                amount_pending: advance?.amountPending ?? (0, advance_credit_util_1.advanceDocumentPending)(Number(row.total || 0), 0),
                for_shipping: this.isForShippingFlag(row.for_shipping),
                sales_order_type: row.sales_order_type,
                channel: row.sales_order_type === 'POS' ? 'caja' : 'branch',
                terminal_name: row.sales_order_type === 'POS'
                    ? row.terminal_first_name || row.terminal_last_name
                        ? this.buildUserName(row.terminal_first_name, row.terminal_last_name)
                        : null
                    : 'Sucursal',
                customer_display_name: customerFields.customer_display_name,
                amount_collected: Number(row.amount_collected || 0),
                collected_at: row.collected_at instanceof Date
                    ? row.collected_at.toISOString()
                    : row.collected_at
                        ? String(row.collected_at)
                        : null,
                invoice_id: invoiceByOrder.get(row.id) ?? null,
            };
        });
    }
    creditCustomerOrderSql() {
        return `(
      so.is_credit = 1
      OR collection.payment_method = 'credit'
      OR COALESCE(collection.amount_credit_mxn, 0) > 0
    )
    AND NOT ${this.walkInCustomerSql('customer')}
    AND EXISTS (
      SELECT 1 FROM customer_credits cc
      WHERE cc.tenant_id = collection.tenant_id
        AND cc.customer_id = customer.id
        AND cc.fiscal_configuration_id = so.fiscal_configuration_id
        AND cc.credit_enabled = 1
    )`;
    }
    walkInCustomerSql(customerAlias) {
        return `(${customerAlias}.fiscal_razon_social = :walkInFiscal OR ${customerAlias}.name = :walkInName)`;
    }
    stampedInvoiceExistsSql(salesOrderAlias) {
        return `EXISTS (
      SELECT 1 FROM electronic_invoices ei
      WHERE ei.tenant_id = collection.tenant_id
        AND ei.source_module = 'sales_orders'
        AND (ei.source_id = ${salesOrderAlias}.id OR ei.id IN (
          SELECT eio.electronic_invoice_id FROM electronic_invoice_orders eio WHERE eio.sales_order_id = ${salesOrderAlias}.id
        ))
        AND ei.stamp_status IN ('stamped', 'cancel_pending', 'cancelled')
    )`;
    }
    async loadSalesOrderPaymentDates(tenantId, orderIds) {
        const dates = new Map();
        if (!orderIds.length) {
            return dates;
        }
        for (const ids of chunkIds(orderIds, 500)) {
            const rows = await this.salesOrderRepo.manager
                .getRepository(sales_order_payment_entity_1.SalesOrderPayment)
                .createQueryBuilder('payment')
                .select('payment.sales_order_id', 'sales_order_id')
                .addSelect("DATE_FORMAT(MAX(payment.payment_date), '%Y-%m-%d')", 'payment_date')
                .where('payment.tenant_id = :tenantId', { tenantId })
                .andWhere('payment.sales_order_id IN (:...ids)', { ids })
                .groupBy('payment.sales_order_id')
                .getRawMany();
            for (const row of rows) {
                const day = row.payment_date ? String(row.payment_date).slice(0, 10) : '';
                if (row.sales_order_id && day) {
                    dates.set(row.sales_order_id, day);
                }
            }
        }
        return dates;
    }
    async loadLatestSaleInvoiceIds(tenantId, orderIds) {
        const chosen = new Map();
        if (!orderIds.length) {
            return new Map();
        }
        const rankOf = (role) => {
            if (role === 'merchandise' || role === 'standard')
                return 0;
            if (role === 'advance')
                return 1;
            return 9;
        };
        for (const ids of chunkIds(orderIds, 500)) {
            const invoices = await this.electronicInvoiceRepo
                .createQueryBuilder('ei')
                .select('ei.source_id', 'source_id')
                .addSelect('ei.id', 'id')
                .addSelect('ei.invoice_role', 'invoice_role')
                .addSelect('ei.stamped_at', 'stamped_at')
                .where('ei.tenant_id = :tenantId', { tenantId })
                .andWhere('ei.source_module = :module', { module: 'sales_orders' })
                .andWhere('ei.source_id IN (:...ids)', { ids })
                .andWhere('ei.stamp_status IN (:...statuses)', {
                statuses: ['stamped', 'cancel_pending'],
            })
                .andWhere('ei.uuid IS NOT NULL')
                .andWhere("ei.tipo_comprobante = 'I'")
                .getRawMany();
            for (const invoice of invoices) {
                const rank = rankOf(invoice.invoice_role);
                if (rank > 1)
                    continue;
                const stampedAt = invoice.stamped_at ? new Date(invoice.stamped_at).getTime() : 0;
                const current = chosen.get(invoice.source_id);
                if (!current ||
                    rank < current.rank ||
                    (rank === current.rank && stampedAt > current.stampedAt)) {
                    chosen.set(invoice.source_id, { id: invoice.id, rank, stampedAt });
                }
            }
        }
        return new Map([...chosen.entries()].map(([orderId, value]) => [orderId, value.id]));
    }
    async getStampedInvoiceOrderIds(tenantId, orderIds) {
        if (!orderIds.length) {
            return new Set();
        }
        const rows = await this.electronicInvoiceRepo
            .createQueryBuilder('ei')
            .select('DISTINCT ei.source_id', 'source_id')
            .where('ei.tenant_id = :tenantId', { tenantId })
            .andWhere('ei.source_module = :module', { module: 'sales_orders' })
            .andWhere('ei.source_id IN (:...orderIds)', { orderIds })
            .andWhere('ei.stamp_status IN (:...statuses)', {
            statuses: ['stamped', 'cancel_pending', 'cancelled'],
        })
            .getRawMany();
        return new Set(rows.map((row) => row.source_id));
    }
    payablePeriodRange(filters) {
        if (!filters.period)
            return null;
        return (0, unclosed_shift_alert_1.resolvePosCalendarRange)(filters.period, filters.date_from, filters.date_to);
    }
    async collectAccountsPayableVendors(tenantId, search, range, fiscalConfigurationId) {
        const pendingOrders = await this.purchaseOrderRepo.find({
            where: {
                tenant_id: tenantId,
                payment_status: 'Pendiente',
            },
            relations: ['vendor', 'payments'],
        });
        const term = search?.trim().toLowerCase();
        const inputs = [];
        for (const order of pendingOrders) {
            if (order.general_status === 'Cancelada')
                continue;
            if (fiscalConfigurationId &&
                order.fiscal_configuration_id !== fiscalConfigurationId) {
                continue;
            }
            if (range && !(0, accounts_payable_currency_util_1.isWithinPayablePeriod)(order.created_at, range.from, range.to))
                continue;
            const summary = this.buildPurchaseOrderPaymentSummary(order);
            if (summary.amount_pending <= 0)
                continue;
            const vendor = order.vendor;
            if (!vendor)
                continue;
            if (term) {
                const matches = (vendor.name ?? '').toLowerCase().includes(term) ||
                    (vendor.razon_social ?? '').toLowerCase().includes(term) ||
                    (vendor.company_name ?? '').toLowerCase().includes(term);
                if (!matches)
                    continue;
            }
            inputs.push({
                vendor_id: vendor.id,
                vendor_name: (0, vendor_profile_util_1.vendorCompanyName)(vendor),
                razon_social: vendor.razon_social,
                company_name: vendor.company_name,
                credit_limit: (0, accounts_payable_currency_util_1.parseCreditLimit)(vendor.credit_limit),
                payment_currency: order.payment_currency,
                amount_pending: summary.amount_pending,
                amount_paid: summary.amount_paid,
            });
        }
        const pending = (0, accounts_payable_currency_util_1.aggregatePayableVendors)(inputs);
        const creditRows = await this.vendorCreditLedger.balancesByVendor(tenantId, fiscalConfigurationId);
        if (!creditRows.length)
            return pending;
        const missingIds = creditRows
            .map((row) => row.vendor_id)
            .filter((id) => !pending.some((row) => row.vendor_id === id));
        const extraVendors = missingIds.length
            ? await this.vendorRepo.find({
                where: { tenant_id: tenantId, id: (0, typeorm_2.In)(missingIds) },
            })
            : [];
        const extraById = new Map(extraVendors.map((vendor) => [vendor.id, vendor]));
        return (0, accounts_payable_currency_util_1.mergeVendorCredits)(pending, creditRows.map((row) => {
            const fromPending = pending.find((item) => item.vendor_id === row.vendor_id);
            const vendor = extraById.get(row.vendor_id);
            if (term && !fromPending && vendor) {
                const matches = (vendor.name ?? '').toLowerCase().includes(term) ||
                    (vendor.razon_social ?? '').toLowerCase().includes(term) ||
                    (vendor.company_name ?? '').toLowerCase().includes(term);
                if (!matches) {
                    return {
                        vendor_id: row.vendor_id,
                        vendor_name: (0, vendor_profile_util_1.vendorCompanyName)(vendor),
                        razon_social: vendor.razon_social,
                        company_name: vendor.company_name,
                        credit_limit: (0, accounts_payable_currency_util_1.parseCreditLimit)(vendor.credit_limit),
                        credit_balance_mxn: 0,
                        credit_balance_usd: 0,
                    };
                }
            }
            return {
                vendor_id: row.vendor_id,
                vendor_name: fromPending?.vendor_name || (0, vendor_profile_util_1.vendorCompanyName)(vendor) || 'Proveedor',
                razon_social: fromPending?.razon_social ?? vendor?.razon_social ?? null,
                company_name: fromPending?.company_name ?? vendor?.company_name ?? null,
                credit_limit: fromPending?.credit_limit ?? (0, accounts_payable_currency_util_1.parseCreditLimit)(vendor?.credit_limit),
                credit_balance_mxn: row.mxn,
                credit_balance_usd: row.usd,
            };
        }));
    }
    async resolvePayableExchangeRate(tenantId) {
        const row = await this.exchangeRateService.getDailyRate(tenantId);
        if (!row) {
            return { exchange_rate: null, exchange_rate_date: null };
        }
        const rawDate = row.rate_date;
        const exchangeRateDate = rawDate instanceof Date ? rawDate.toISOString().slice(0, 10) : rawDate ? String(rawDate).slice(0, 10) : null;
        return {
            exchange_rate: Number(row.exchange_rate),
            exchange_rate_date: exchangeRateDate,
        };
    }
    payableExcelSheets(rows, currency, searchLabel, dailyRate, detail = []) {
        const banner = this.payableRateBanner(dailyRate);
        const sheets = [];
        if (currency === query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL) {
            sheets.push(this.payableAmbosSheet(rows, searchLabel, dailyRate, banner));
            sheets.push(this.ambosDetailSheet('Cuentas por pagar', 'Por pagar', detail, searchLabel, banner));
        }
        const views = currency === query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL
            ? [query_accounting_base_dto_1.AccountsPayableCurrencyView.MXN, query_accounting_base_dto_1.AccountsPayableCurrencyView.USD]
            : [currency];
        for (const view of views) {
            const isUsd = view === query_accounting_base_dto_1.AccountsPayableCurrencyView.USD;
            const list = (0, accounts_payable_currency_util_1.sortPayableVendors)((0, accounts_payable_currency_util_1.filterPayableVendors)(rows, view), view);
            sheets.push({
                sheetName: isUsd ? 'Dólares USD' : 'Pesos MXN',
                title: isUsd ? 'Cuentas por pagar — dólares' : 'Cuentas por pagar — pesos',
                banner,
                subtitle: (0, excel_export_util_1.buildExportSubtitle)([
                    isUsd ? 'Montos en USD' : 'Montos en MXN',
                    searchLabel,
                    `${list.length} proveedores`,
                ]),
                headerColor: isUsd ? 'FF047857' : 'FF1D4ED8',
                titleColor: isUsd ? 'FF065F46' : 'FF1E3A8A',
                columns: [
                    { header: 'Razón social', key: 'vendor', width: 36 },
                    { header: 'OC pendientes', key: 'pending_orders', width: 16, type: 'integer' },
                    { header: 'Monto adeudado', key: 'amount_pending', width: 18, type: 'currency' },
                    { header: 'Saldo a favor', key: 'credit_balance', width: 16, type: 'currency' },
                    { header: 'Total en pesos', key: 'amount_total_mxn', width: 18, type: 'currency' },
                    { header: 'Progreso', key: 'progress', width: 14, type: 'percent' },
                ],
                rows: list.map((row) => ({
                    vendor: this.payableVendorLabel(row),
                    pending_orders: isUsd ? row.pending_order_count_usd : row.pending_order_count_mxn,
                    amount_pending: isUsd ? row.amount_pending_usd : row.amount_pending_mxn,
                    credit_balance: isUsd ? row.credit_balance_usd : row.credit_balance_mxn,
                    amount_total_mxn: (0, accounts_payable_currency_util_1.payableTotalInMxn)(isUsd ? 0 : row.amount_pending_mxn, isUsd ? row.amount_pending_usd : 0, dailyRate.exchange_rate),
                    progress: isUsd ? row.progress_percentage_usd : row.progress_percentage_mxn,
                })),
            });
        }
        return sheets;
    }
    payableAmbosSheet(rows, searchLabel, dailyRate, banner) {
        const list = (0, accounts_payable_currency_util_1.sortPayableVendors)((0, accounts_payable_currency_util_1.filterPayableVendors)(rows, query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL), query_accounting_base_dto_1.AccountsPayableCurrencyView.ALL);
        const data = list.map((row) => ({
            vendor: this.payableVendorLabel(row),
            orders_mxn: row.pending_order_count_mxn,
            amount_mxn: row.amount_pending_mxn,
            credit_mxn: row.credit_balance_mxn,
            orders_usd: row.pending_order_count_usd,
            amount_usd: row.amount_pending_usd,
            credit_usd: row.credit_balance_usd,
            amount_total_mxn: (0, accounts_payable_currency_util_1.payableTotalInMxn)(row.amount_pending_mxn, row.amount_pending_usd, dailyRate.exchange_rate),
        }));
        const totalMxn = roundPayableMoney(data.reduce((sum, row) => sum + row.amount_mxn, 0));
        const totalUsd = roundPayableMoney(data.reduce((sum, row) => sum + row.amount_usd, 0));
        const totalCreditMxn = roundPayableMoney(data.reduce((sum, row) => sum + row.credit_mxn, 0));
        const totalCreditUsd = roundPayableMoney(data.reduce((sum, row) => sum + row.credit_usd, 0));
        const totalInMxn = (0, accounts_payable_currency_util_1.payableTotalInMxn)(totalMxn, totalUsd, dailyRate.exchange_rate);
        return {
            sheetName: 'Ambos',
            title: 'Cuentas por pagar — ambos',
            banner,
            subtitle: (0, excel_export_util_1.buildExportSubtitle)([
                'Pesos + dólares × tipo de cambio del sistema',
                searchLabel,
                `${list.length} proveedores`,
            ]),
            headerColor: 'FF4338CA',
            titleColor: 'FF312E81',
            columns: [
                { header: 'Razón social', key: 'vendor', width: 36 },
                { header: 'OC pesos', key: 'orders_mxn', width: 12, type: 'integer' },
                { header: 'Adeudado en pesos', key: 'amount_mxn', width: 20, type: 'currency' },
                { header: 'A favor pesos', key: 'credit_mxn', width: 16, type: 'currency' },
                { header: 'OC dólares', key: 'orders_usd', width: 14, type: 'integer' },
                { header: 'Adeudado en dólares', key: 'amount_usd', width: 20, type: 'currency' },
                { header: 'A favor dólares', key: 'credit_usd', width: 16, type: 'currency' },
                { header: 'Total en pesos', key: 'amount_total_mxn', width: 20, type: 'currency' },
            ],
            rows: [
                ...data,
                {
                    vendor: 'Total',
                    orders_mxn: data.reduce((sum, row) => sum + row.orders_mxn, 0),
                    amount_mxn: totalMxn,
                    credit_mxn: totalCreditMxn,
                    orders_usd: data.reduce((sum, row) => sum + row.orders_usd, 0),
                    amount_usd: totalUsd,
                    credit_usd: totalCreditUsd,
                    amount_total_mxn: totalInMxn,
                },
            ],
        };
    }
    payableRateBanner(dailyRate) {
        const rate = (0, accounts_payable_currency_util_1.normalizeExchangeRate)(dailyRate.exchange_rate);
        if (rate == null)
            return 'Sin tipo de cambio en el sistema';
        const formatted = formatPayableRate(rate);
        const date = formatPayableRateDate(dailyRate.exchange_rate_date);
        return date
            ? `Tipo de cambio del sistema: ${formatted}  ·  ${date}`
            : `Tipo de cambio del sistema: ${formatted}`;
    }
    async collectPayableDetailLines(tenantId, search, range, fiscalConfigurationId) {
        const pendingOrders = await this.purchaseOrderRepo.find({
            where: {
                tenant_id: tenantId,
                payment_status: 'Pendiente',
            },
            relations: ['vendor', 'payments'],
        });
        const term = search?.trim().toLowerCase();
        const lines = [];
        for (const order of pendingOrders) {
            if (order.general_status === 'Cancelada')
                continue;
            if (fiscalConfigurationId &&
                order.fiscal_configuration_id !== fiscalConfigurationId) {
                continue;
            }
            if (range && !(0, accounts_payable_currency_util_1.isWithinPayablePeriod)(order.created_at, range.from, range.to))
                continue;
            const summary = this.buildPurchaseOrderPaymentSummary(order);
            if (summary.amount_pending <= 0)
                continue;
            const vendor = order.vendor;
            if (!vendor)
                continue;
            const razonSocial = vendor.razon_social?.trim() || (0, vendor_profile_util_1.vendorCompanyName)(vendor) || '—';
            if (term) {
                const matches = (vendor.name ?? '').toLowerCase().includes(term) ||
                    (vendor.razon_social ?? '').toLowerCase().includes(term) ||
                    (vendor.company_name ?? '').toLowerCase().includes(term);
                if (!matches)
                    continue;
            }
            const dated = toDetailDate(order.created_at);
            const methods = [
                ...new Set((order.payments ?? [])
                    .map((payment) => payment.payment_method?.trim())
                    .filter((method) => Boolean(method))),
            ];
            lines.push({
                razon_social: razonSocial,
                date: dated.display,
                sort_date: dated.sort,
                folio: order.folio?.trim() || '',
                invoice: vendorInvoiceLabel(order),
                payment_type: methods.length ? methods.join(' + ') : 'Pendiente',
                currency: (0, accounts_payable_currency_util_1.normalizePayableCurrency)(order.payment_currency),
                amount: summary.amount_pending,
            });
        }
        return sortCurrencyDetailLines(lines);
    }
    ambosDetailSheet(titlePrefix, amountHeader, lines, searchLabel, banner) {
        const totalMxn = roundPayableMoney(lines.filter((line) => line.currency === 'MXN').reduce((sum, line) => sum + line.amount, 0));
        const totalUsd = roundPayableMoney(lines.filter((line) => line.currency === 'USD').reduce((sum, line) => sum + line.amount, 0));
        return {
            sheetName: 'Ambos detallado',
            title: `${titlePrefix} — ambos detallado`,
            banner,
            subtitle: (0, excel_export_util_1.buildExportSubtitle)([
                'Órdenes por razón social y fecha',
                searchLabel,
                `${lines.length} órdenes`,
            ]),
            headerColor: 'FF4338CA',
            titleColor: 'FF312E81',
            columns: [
                { header: 'Razón social', key: 'razon_social', width: 36 },
                { header: 'Fecha', key: 'date', width: 14 },
                { header: 'Folio', key: 'folio', width: 16 },
                { header: 'Factura', key: 'invoice', width: 24 },
                { header: 'Tipo de pago', key: 'payment_type', width: 22 },
                { header: 'Moneda', key: 'currency', width: 12 },
                { header: amountHeader, key: 'amount', width: 18, type: 'currency' },
            ],
            rows: [
                ...lines.map((line) => ({
                    razon_social: line.razon_social,
                    date: line.date,
                    folio: line.folio,
                    invoice: line.invoice,
                    payment_type: line.payment_type,
                    currency: line.currency,
                    amount: line.amount,
                })),
                {
                    razon_social: 'Total MXN',
                    date: '',
                    folio: '',
                    invoice: '',
                    payment_type: '',
                    currency: 'MXN',
                    amount: totalMxn,
                },
                {
                    razon_social: 'Total USD',
                    date: '',
                    folio: '',
                    invoice: '',
                    payment_type: '',
                    currency: 'USD',
                    amount: totalUsd,
                },
            ],
        };
    }
    payableVendorLabel(row) {
        return row.razon_social?.trim() || row.company_name?.trim() || row.vendor_name?.trim() || '—';
    }
    buildPurchaseOrderPaymentSummary(order) {
        const total = (0, purchase_order_payable_total_util_1.resolvePurchaseOrderPayableTotal)(order);
        const amountPaid = (order.payments ?? []).reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
        const amountPending = Math.max(total - amountPaid, 0);
        return {
            amount_paid: Number(amountPaid.toFixed(2)),
            amount_pending: Number(amountPending.toFixed(2)),
        };
    }
    buildPosCollectionsQuery(tenantId, filters, periodFrom, periodTo, customerType, dateBasis = query_accounting_base_dto_1.PosCollectionDateBasis.SHIFT) {
        const qb = this.collectionRepo
            .createQueryBuilder('collection')
            .innerJoinAndSelect('collection.sales_order', 'so')
            .innerJoinAndSelect('collection.pos_daily_shift', 'shift')
            .innerJoinAndSelect('collection.customer', 'customer')
            .leftJoinAndSelect('so.seller_user', 'seller_user')
            .leftJoinAndSelect('collection.collected_by_user', 'collected_by_user')
            .leftJoinAndSelect('so.billing_branch', 'sale_branch')
            .leftJoinAndSelect('so.warehouse', 'warehouse')
            .leftJoinAndSelect('warehouse.billing_branch', 'warehouse_branch')
            .leftJoinAndSelect('shift.billing_branch', 'shift_branch');
        this.applyPosCollectionScope(qb, tenantId, filters.billing_branch_id, periodFrom, periodTo, dateBasis, customerType, filters.search, filters.credit_only ? undefined : filters.payment_method, filters.credit_only);
        return qb;
    }
    async aggregatePosCollections(tenantId, filters, periodFrom, periodTo, dateBasis, customerType, search, paymentMethod) {
        const walkInSql = this.walkInCustomerSql('customer');
        const stampedSql = this.stampedInvoiceExistsSql('so');
        const qb = this.collectionRepo
            .createQueryBuilder('collection')
            .innerJoin('collection.sales_order', 'so')
            .innerJoin('collection.pos_daily_shift', 'shift')
            .innerJoin('collection.customer', 'customer')
            .select('COUNT(collection.id)', 'orders_collected')
            .addSelect('COALESCE(SUM(collection.order_total_mxn), 0)', 'amount_collected')
            .addSelect(`SUM(CASE WHEN ${walkInSql} AND NOT ${stampedSql} THEN 1 ELSE 0 END)`, 'walk_in_count')
            .addSelect(`SUM(CASE WHEN ${stampedSql} THEN 1 ELSE 0 END)`, 'invoiced_count')
            .addSelect(`SUM(CASE WHEN ${(0, pos_collection_payment_totals_util_1.paymentMethodMatchSql)('cash')} THEN 1 ELSE 0 END)`, 'cash_orders')
            .addSelect(`COALESCE(SUM(${(0, pos_collection_payment_totals_util_1.paymentMethodAmountSql)('cash')}), 0)`, 'cash_amount')
            .addSelect(`SUM(CASE WHEN ${(0, pos_collection_payment_totals_util_1.paymentMethodMatchSql)('transfer')} THEN 1 ELSE 0 END)`, 'transfer_orders')
            .addSelect(`COALESCE(SUM(${(0, pos_collection_payment_totals_util_1.paymentMethodAmountSql)('transfer')}), 0)`, 'transfer_amount')
            .addSelect(`SUM(CASE WHEN ${(0, pos_collection_payment_totals_util_1.paymentMethodMatchSql)('card')} THEN 1 ELSE 0 END)`, 'card_orders')
            .addSelect(`COALESCE(SUM(${(0, pos_collection_payment_totals_util_1.paymentMethodAmountSql)('card')}), 0)`, 'card_amount')
            .addSelect(`SUM(CASE WHEN ${(0, pos_collection_payment_totals_util_1.paymentMethodMatchSql)('check')} THEN 1 ELSE 0 END)`, 'check_orders')
            .addSelect(`COALESCE(SUM(${(0, pos_collection_payment_totals_util_1.paymentMethodAmountSql)('check')}), 0)`, 'check_amount')
            .addSelect(`SUM(CASE WHEN ${(0, pos_collection_payment_totals_util_1.paymentMethodMatchSql)('credit')} THEN 1 ELSE 0 END)`, 'credit_orders')
            .addSelect(`COALESCE(SUM(${(0, pos_collection_payment_totals_util_1.paymentMethodAmountSql)('credit')}), 0)`, 'credit_amount');
        this.applyPosCollectionScope(qb, tenantId, filters.billing_branch_id, periodFrom, periodTo, dateBasis, customerType, search, filters.credit_only ? undefined : paymentMethod, filters.credit_only);
        qb.setParameter('walkInFiscal', WALK_IN_FISCAL_NAME).setParameter('walkInName', WALK_IN_DISPLAY_NAME);
        const row = await qb.getRawOne();
        return {
            orders_collected: Number(row?.orders_collected || 0),
            amount_collected: Number(Number(row?.amount_collected || 0).toFixed(2)),
            walk_in_count: Number(row?.walk_in_count || 0),
            invoiced_count: Number(row?.invoiced_count || 0),
            by_payment_method: row
                ? (0, pos_collection_payment_totals_util_1.buildPaymentMethodTotals)(row)
                : (0, pos_collection_payment_totals_util_1.emptyPaymentMethodTotals)(),
        };
    }
    applyPosCollectionScope(qb, tenantId, branchId, periodFrom, periodTo, dateBasis, customerType, search, paymentMethod, creditOnly = false) {
        qb.where('collection.tenant_id = :tenantId', { tenantId }).andWhere('shift.billing_branch_id = :branchId', { branchId });
        if (dateBasis === query_accounting_base_dto_1.PosCollectionDateBasis.COLLECTED) {
            qb.andWhere(`${(0, unclosed_shift_alert_1.posCalendarDateSql)('collection.created_at')} >= :periodFrom`, { periodFrom })
                .andWhere(`${(0, unclosed_shift_alert_1.posCalendarDateSql)('collection.created_at')} <= :periodTo`, { periodTo });
        }
        else {
            qb.andWhere('shift.shift_date >= :periodFrom', { periodFrom }).andWhere('shift.shift_date <= :periodTo', { periodTo });
        }
        if (creditOnly) {
            qb.andWhere(this.creditCustomerOrderSql(), {
                walkInFiscal: WALK_IN_FISCAL_NAME,
                walkInName: WALK_IN_DISPLAY_NAME,
            });
        }
        if (customerType === query_accounting_base_dto_1.PosCollectionCustomerType.WALK_IN && !creditOnly) {
            qb.andWhere(this.walkInCustomerSql('customer'), {
                walkInFiscal: WALK_IN_FISCAL_NAME,
                walkInName: WALK_IN_DISPLAY_NAME,
            }).andWhere(`NOT ${this.stampedInvoiceExistsSql('so')}`);
        }
        else if (customerType === query_accounting_base_dto_1.PosCollectionCustomerType.INVOICED) {
            qb.andWhere(this.stampedInvoiceExistsSql('so'));
        }
        if (paymentMethod && !creditOnly) {
            qb.andWhere((0, pos_collection_payment_totals_util_1.paymentMethodMatchSql)(paymentMethod));
        }
        const term = search?.trim();
        if (term) {
            qb.andWhere(`(so.folio ILIKE :search
          OR customer.name ILIKE :search
          OR customer.lastname ILIKE :search
          OR customer.company_name ILIKE :search
          OR so.walk_in_name ILIKE :search
          OR so.walk_in_rfc ILIKE :search)`, { search: `%${term}%` });
        }
    }
    async loadOrderAdvanceDisplay(tenantId, orderIds) {
        const result = new Map();
        const ids = [...new Set(orderIds.filter(Boolean))];
        if (ids.length === 0) {
            return result;
        }
        const [orders, paymentRows, quotations] = await Promise.all([
            this.salesOrderRepo.find({
                where: { tenant_id: tenantId, id: (0, typeorm_2.In)(ids) },
                select: ['id', 'total', 'advance_invoice_id'],
            }),
            this.salesOrderRepo.manager
                .getRepository(sales_order_payment_entity_1.SalesOrderPayment)
                .createQueryBuilder('payment')
                .select('payment.sales_order_id', 'sales_order_id')
                .addSelect('COALESCE(SUM(payment.amount), 0)', 'paid')
                .addSelect(`COALESCE(SUM(CASE WHEN payment.source = 'advance' THEN payment.amount ELSE 0 END), 0)`, 'advance')
                .where('payment.tenant_id = :tenantId', { tenantId })
                .andWhere('payment.sales_order_id IN (:...ids)', { ids })
                .groupBy('payment.sales_order_id')
                .getRawMany(),
            this.salesOrderRepo.manager.getRepository(quotation_entity_1.Quotation).find({
                where: { tenant_id: tenantId, converted_to_sales_order_id: (0, typeorm_2.In)(ids) },
                select: ['id', 'converted_to_sales_order_id', 'advance_requested_total'],
            }),
        ]);
        const paidByOrder = new Map(paymentRows.map((row) => [
            row.sales_order_id,
            { paid: Number(row.paid || 0), advance: Number(row.advance || 0) },
        ]));
        const requestedByOrder = new Map();
        for (const quote of quotations) {
            if (!quote.converted_to_sales_order_id)
                continue;
            const requested = Number(quote.advance_requested_total || 0);
            if (requested > 0.009) {
                requestedByOrder.set(quote.converted_to_sales_order_id, requested);
            }
        }
        for (const order of orders) {
            const paid = paidByOrder.get(order.id)?.paid ?? 0;
            const advanceGiven = (0, advance_credit_util_1.roundAdvanceMoney)(paidByOrder.get(order.id)?.advance ?? 0);
            const requested = requestedByOrder.get(order.id) ?? (order.advance_invoice_id ? advanceGiven : 0);
            const hasAdvance = Boolean(order.advance_invoice_id) || advanceGiven > 0.009 || requested > 0.009;
            result.set(order.id, {
                hasAdvance,
                advanceGiven,
                amountPending: (0, advance_credit_util_1.advanceDocumentPending)(Number(order.total || 0), paid),
                requested,
            });
        }
        return result;
    }
    async loadAdvanceCreditRows(tenantId, filters, periodFrom, periodTo, search) {
        const branchId = filters.billing_branch_id;
        const quotationRows = await this.salesOrderRepo.manager
            .getRepository(quotation_entity_1.Quotation)
            .createQueryBuilder('quotation')
            .innerJoinAndSelect('quotation.customer', 'customer')
            .leftJoinAndSelect('quotation.seller_user', 'seller_user')
            .leftJoinAndSelect('quotation.billing_branch', 'branch')
            .leftJoin('quotation.warehouse', 'warehouse')
            .where('quotation.tenant_id = :tenantId', { tenantId })
            .andWhere('quotation.general_status = :openStatus', { openStatus: 'Creada' })
            .andWhere('quotation.converted_to_sales_order_id IS NULL')
            .andWhere('quotation.advance_requested_total > 0')
            .andWhere('(quotation.billing_branch_id = :branchId OR warehouse.billing_branch_id = :branchId)', { branchId })
            .andWhere(`NOT ${this.walkInCustomerSql('customer')}`, {
            walkInFiscal: WALK_IN_FISCAL_NAME,
            walkInName: WALK_IN_DISPLAY_NAME,
        })
            .andWhere(`EXISTS (
          SELECT 1 FROM customer_credits cc
          WHERE cc.tenant_id = quotation.tenant_id
            AND cc.customer_id = customer.id
            AND cc.fiscal_configuration_id = quotation.fiscal_configuration_id
            AND cc.credit_enabled = 1
        )`)
            .getMany();
        const quoteIds = quotationRows.map((row) => row.id);
        const advancePayments = quoteIds.length
            ? await this.salesOrderRepo.manager.getRepository(advance_shift_payment_entity_1.AdvanceShiftPayment).find({
                where: { tenant_id: tenantId, quotation_id: (0, typeorm_2.In)(quoteIds), voided_at: (0, typeorm_2.IsNull)() },
            })
            : [];
        const paidByQuote = new Map();
        const paidAtByQuote = new Map();
        for (const payment of advancePayments) {
            if (!payment.quotation_id)
                continue;
            paidByQuote.set(payment.quotation_id, (0, advance_credit_util_1.roundAdvanceMoney)((paidByQuote.get(payment.quotation_id) ?? 0) + Number(payment.amount_mxn || 0)));
            const current = paidAtByQuote.get(payment.quotation_id);
            if (!current || payment.created_at > current) {
                paidAtByQuote.set(payment.quotation_id, payment.created_at);
            }
        }
        const orders = await this.salesOrderRepo
            .createQueryBuilder('so')
            .innerJoinAndSelect('so.customer', 'customer')
            .leftJoinAndSelect('so.seller_user', 'seller_user')
            .leftJoinAndSelect('so.billing_branch', 'branch')
            .leftJoin('so.warehouse', 'warehouse')
            .where('so.tenant_id = :tenantId', { tenantId })
            .andWhere('so.general_status != :cancelled', { cancelled: 'Cancelada' })
            .andWhere(this.posBranchSql(), { branchId })
            .andWhere(`NOT EXISTS (
          SELECT 1 FROM pos_sale_collections collection
          WHERE collection.sales_order_id = so.id
            AND collection.tenant_id = so.tenant_id
        )`)
            .andWhere(`(
          so.advance_invoice_id IS NOT NULL
          OR EXISTS (
            SELECT 1 FROM inv_s_quotations quote
            WHERE quote.converted_to_sales_order_id = so.id
              AND quote.tenant_id = so.tenant_id
              AND quote.advance_requested_total > 0
          )
          OR EXISTS (
            SELECT 1 FROM inv_s_sales_order_payments payment
            WHERE payment.sales_order_id = so.id
              AND payment.tenant_id = so.tenant_id
              AND payment.source = 'advance'
          )
        )`)
            .andWhere(`NOT ${this.walkInCustomerSql('customer')}`, {
            walkInFiscal: WALK_IN_FISCAL_NAME,
            walkInName: WALK_IN_DISPLAY_NAME,
        })
            .andWhere(`EXISTS (
          SELECT 1 FROM customer_credits cc
          WHERE cc.tenant_id = so.tenant_id
            AND cc.customer_id = customer.id
            AND cc.fiscal_configuration_id = so.fiscal_configuration_id
            AND cc.credit_enabled = 1
        )`)
            .getMany();
        const [advanceByOrder, quotationFolios] = await Promise.all([
            this.loadOrderAdvanceDisplay(tenantId, orders.map((order) => order.id)),
            this.loadSourceQuotationFolios(tenantId, orders.map((order) => order.converted_from_quotation_id), orders.map((order) => order.id)),
        ]);
        const term = search.trim().toLowerCase();
        const rows = [];
        for (const quote of quotationRows) {
            const paid = paidByQuote.get(quote.id) ?? 0;
            const pending = (0, advance_credit_util_1.advanceDocumentPending)(Number(quote.total || 0), paid);
            if (pending <= 0.009) {
                continue;
            }
            const occurredAt = paidAtByQuote.get(quote.id) ?? quote.created_at;
            if (!this.calendarDateInRange(occurredAt, periodFrom, periodTo) &&
                !this.calendarDateInRange(quote.created_at, periodFrom, periodTo)) {
                continue;
            }
            const customerFields = this.buildCustomerFields(quote.customer);
            if (term && !this.advanceRowMatchesSearch(term, quote.folio, customerFields, null)) {
                continue;
            }
            rows.push({
                id: quote.id,
                sales_order_id: null,
                is_credit_payment: false,
                sale_kind: 'advance',
                collection_id: null,
                folio: quote.folio,
                total: pending,
                payment_status: 'Pendiente',
                general_status: quote.general_status,
                created_at: quote.created_at,
                payment_date: paid > 0 ? this.calendarDay(paidAtByQuote.get(quote.id)) : null,
                collected_at: occurredAt,
                shift_date: null,
                billing_branch: this.mapCollectionBranch(quote.billing_branch),
                payment_method: paid > 0 ? 'advance' : null,
                payment_method_label: 'Anticipo',
                payment_breakdown_label: null,
                has_stamped_invoice: false,
                has_advance: true,
                advance_given: (0, advance_credit_util_1.roundAdvanceMoney)(paid),
                amount_pending: pending,
                walk_in_name: null,
                walk_in_rfc: null,
                for_shipping: false,
                ...customerFields,
                is_walk_in: false,
                seller_user: quote.seller_user
                    ? {
                        id: quote.seller_user.id,
                        first_name: quote.seller_user.first_name,
                        last_name: quote.seller_user.last_name,
                        pos_user_code: quote.seller_user.pos_user_code ?? null,
                    }
                    : null,
                collected_by_user: null,
                document_kind: 'quotation',
                source_quotation_folio: null,
            });
        }
        for (const order of orders) {
            const advance = advanceByOrder.get(order.id);
            if (!advance?.hasAdvance)
                continue;
            const pending = Number(advance.amountPending || 0);
            if (pending <= 0.009)
                continue;
            if (!this.calendarDateInRange(order.created_at, periodFrom, periodTo)) {
                continue;
            }
            const customerFields = this.buildCustomerFields(order.customer);
            if (term && !this.advanceRowMatchesSearch(term, order.folio, customerFields, order.walk_in_rfc)) {
                continue;
            }
            rows.push({
                id: order.id,
                sales_order_id: order.id,
                is_credit_payment: false,
                sale_kind: order.is_credit ? 'credit' : 'advance',
                collection_id: null,
                folio: order.folio,
                total: pending,
                payment_status: order.payment_status,
                general_status: order.general_status,
                created_at: order.created_at,
                payment_date: null,
                collected_at: order.created_at,
                shift_date: null,
                billing_branch: this.mapCollectionBranch(order.billing_branch),
                payment_method: 'advance',
                payment_method_label: 'Anticipo',
                payment_breakdown_label: null,
                has_stamped_invoice: Boolean(order.advance_invoice_id),
                has_advance: true,
                advance_given: advance.advanceGiven,
                amount_pending: advance.amountPending,
                walk_in_name: order.walk_in_name,
                walk_in_rfc: order.walk_in_rfc,
                for_shipping: this.isForShippingFlag(order.for_shipping),
                ...customerFields,
                is_walk_in: false,
                seller_user: order.seller_user
                    ? {
                        id: order.seller_user.id,
                        first_name: order.seller_user.first_name,
                        last_name: order.seller_user.last_name,
                        pos_user_code: order.seller_user.pos_user_code ?? null,
                    }
                    : null,
                collected_by_user: null,
                document_kind: 'sales_order',
                source_quotation_folio: this.sourceQuotationFolio(order, quotationFolios),
            });
        }
        return rows;
    }
    calendarDateInRange(value, from, to) {
        const day = this.calendarDay(value);
        if (!day)
            return false;
        return day >= from && day <= to;
    }
    calendarDay(value) {
        if (!value)
            return null;
        const date = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(date.getTime()))
            return null;
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Tijuana',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(date);
    }
    advanceRowMatchesSearch(term, folio, customer, rfc) {
        const haystack = [folio, customer.customer_company_name, customer.customer_person_name, rfc]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        return haystack.includes(term);
    }
    async loadSourceQuotationFolios(tenantId, quotationIds, salesOrderIds = []) {
        const quoteIds = [...new Set(quotationIds.filter((id) => Boolean(id)))];
        const orderIds = [...new Set(salesOrderIds.filter((id) => Boolean(id)))];
        const byQuotationId = new Map();
        const bySalesOrderId = new Map();
        if (!quoteIds.length && !orderIds.length)
            return { byQuotationId, bySalesOrderId };
        const qb = this.salesOrderRepo.manager
            .getRepository(quotation_entity_1.Quotation)
            .createQueryBuilder('qt')
            .select(['qt.id', 'qt.folio', 'qt.converted_to_sales_order_id'])
            .where('qt.tenant_id = :tenantId', { tenantId });
        if (quoteIds.length && orderIds.length) {
            qb.andWhere('(qt.id IN (:...quoteIds) OR qt.converted_to_sales_order_id IN (:...orderIds))', { quoteIds, orderIds });
        }
        else if (quoteIds.length) {
            qb.andWhere('qt.id IN (:...quoteIds)', { quoteIds });
        }
        else {
            qb.andWhere('qt.converted_to_sales_order_id IN (:...orderIds)', { orderIds });
        }
        const rows = await qb.getMany();
        for (const row of rows) {
            if (!row.folio)
                continue;
            byQuotationId.set(row.id, row.folio);
            if (row.converted_to_sales_order_id) {
                bySalesOrderId.set(row.converted_to_sales_order_id, row.folio);
            }
        }
        return { byQuotationId, bySalesOrderId };
    }
    sourceQuotationFolio(order, folios) {
        const fromQuote = order?.converted_from_quotation_id
            ? folios.byQuotationId.get(order.converted_from_quotation_id)
            : null;
        if (fromQuote)
            return fromQuote;
        if (!order?.id)
            return null;
        return folios.bySalesOrderId.get(order.id) ?? null;
    }
    mapPosCollectionRow(collection, stampedOrderIds, paymentDates, advanceByOrder = new Map(), quotationFolios = {
        byQuotationId: new Map(),
        bySalesOrderId: new Map(),
    }) {
        const order = collection.sales_order;
        const customer = collection.customer;
        const customerFields = this.buildCustomerFields(customer);
        const hasStampedInvoice = order ? stampedOrderIds.has(order.id) : false;
        const billingBranch = this.mapCollectionBranch(order?.billing_branch ??
            order?.warehouse?.billing_branch ??
            collection.pos_daily_shift?.billing_branch);
        const paymentDisplay = (0, sales_order_payment_display_util_1.buildSalesOrderPaymentDisplay)({
            collection: {
                payment_method: collection.payment_method,
                amount_cash_mxn: collection.amount_cash_mxn,
                amount_cash_usd: collection.amount_cash_usd,
                amount_transfer_mxn: collection.amount_transfer_mxn,
                transfer_payments: collection.transfer_payments,
                amount_card_mxn: collection.amount_card_mxn,
                amount_check_mxn: collection.amount_check_mxn,
                amount_check_usd: collection.amount_check_usd,
                amount_credit_mxn: collection.amount_credit_mxn,
                card_payments: collection.card_payments,
            },
        });
        const paymentMethod = paymentDisplay.payment_method ?? collection.payment_method;
        const paymentMethodLabel = paymentDisplay.payment_method_label ??
            (paymentMethod && paymentMethod in sales_order_payment_display_util_1.SALES_ORDER_PAYMENT_METHOD_LABELS
                ? sales_order_payment_display_util_1.SALES_ORDER_PAYMENT_METHOD_LABELS[paymentMethod]
                : paymentMethod ?? null);
        const advance = order?.id ? advanceByOrder.get(order.id) : undefined;
        const documentTotal = Number(order?.total || collection.order_total_mxn || 0);
        return {
            id: order?.id ?? collection.sales_order_id,
            sales_order_id: (order?.id ?? collection.sales_order_id),
            is_credit_payment: false,
            sale_kind: (order?.is_credit ? 'credit' : 'cash'),
            document_kind: 'sales_order',
            collection_id: collection.id,
            folio: order?.folio ?? null,
            source_quotation_folio: this.sourceQuotationFolio(order, quotationFolios),
            total: Number(collection.order_total_mxn),
            has_advance: advance?.hasAdvance ?? false,
            advance_given: advance?.advanceGiven ?? 0,
            amount_pending: advance?.amountPending ?? (0, advance_credit_util_1.advanceDocumentPending)(documentTotal, 0),
            payment_status: order?.payment_status ?? null,
            general_status: order?.general_status ?? null,
            created_at: order?.created_at ?? null,
            payment_date: order?.id ? paymentDates.get(order.id) ?? null : null,
            collected_at: collection.created_at,
            shift_date: collection.pos_daily_shift?.shift_date
                ? (0, unclosed_shift_alert_1.toDateOnlyString)(collection.pos_daily_shift.shift_date)
                : null,
            billing_branch: billingBranch,
            payment_method: (paymentMethod ?? null),
            payment_method_label: paymentMethodLabel,
            payment_breakdown_label: paymentDisplay.payment_breakdown_label,
            has_stamped_invoice: hasStampedInvoice,
            walk_in_name: order?.walk_in_name ?? null,
            walk_in_rfc: order?.walk_in_rfc ?? null,
            for_shipping: this.isForShippingFlag(order?.for_shipping),
            ...customerFields,
            is_walk_in: customer ? (0, pos_sale_collection_mapper_1.isWalkInCustomer)(customer) : false,
            seller_user: order?.seller_user
                ? {
                    id: order.seller_user.id,
                    first_name: order.seller_user.first_name,
                    last_name: order.seller_user.last_name,
                    pos_user_code: order.seller_user.pos_user_code ?? null,
                }
                : null,
            collected_by_user: collection.collected_by_user
                ? {
                    id: collection.collected_by_user.id,
                    first_name: collection.collected_by_user.first_name,
                    last_name: collection.collected_by_user.last_name,
                    pos_user_code: collection.collected_by_user.pos_user_code ?? null,
                }
                : null,
        };
    }
    mapCollectionBranch(branch) {
        if (!branch) {
            return null;
        }
        const code = branch.code?.trim() || null;
        const city = branch.city?.trim() || null;
        if (!branch.id && !code && !city) {
            return null;
        }
        return {
            id: branch.id ?? null,
            code,
            city,
            label: [code, city].filter(Boolean).join(' · ') || null,
        };
    }
    excelSaleKindLabel(kind) {
        if (kind === 'advance')
            return 'Anticipo';
        if (kind === 'credit')
            return 'Crédito';
        return 'Contado';
    }
    excelPaymentMethodLabel(mapped) {
        const label = mapped.payment_breakdown_label || mapped.payment_method_label || mapped.payment_method || '';
        return mapped.is_credit_payment && label ? `Abono · ${label}` : label;
    }
    formatPosUserLabel(user) {
        if (!user)
            return '';
        return this.buildUserName(user.first_name, user.last_name);
    }
    buildUserName(firstName, lastName) {
        return [firstName, lastName].filter(Boolean).join(' ').trim() || 'Sin nombre';
    }
    buildCustomerFields(customer) {
        const companyName = customer?.company_name?.trim() || null;
        const personName = [customer?.name, customer?.lastname].filter(Boolean).join(' ').trim() || null;
        const displayName = companyName ||
            personName ||
            customer?.fiscal_razon_social?.trim() ||
            null;
        return {
            customer_company_name: companyName,
            customer_person_name: personName,
            customer_display_name: displayName,
        };
    }
};
exports.AccountingService = AccountingService;
exports.AccountingService = AccountingService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sales_order_entity_1.SalesOrder)),
    __param(1, (0, typeorm_1.InjectRepository)(pos_sale_collection_entity_1.PosSaleCollection)),
    __param(2, (0, typeorm_1.InjectRepository)(pos_daily_shift_entity_1.PosDailyShift)),
    __param(3, (0, typeorm_1.InjectRepository)(electronic_invoice_entity_1.ElectronicInvoice)),
    __param(4, (0, typeorm_1.InjectRepository)(purchase_order_batch_entity_1.PurchaseOrderBatch)),
    __param(5, (0, typeorm_1.InjectRepository)(vendor_entity_1.Vendor)),
    __param(6, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        pos_shifts_service_1.PosShiftsService,
        exchange_rate_service_1.ExchangeRateService,
        vendor_credit_ledger_service_1.VendorCreditLedgerService])
], AccountingService);
function roundPayableMoney(value) {
    return Number(value.toFixed(2));
}
function formatPayableRate(rate) {
    const [whole, fraction = ''] = rate.toFixed(4).split('.');
    const trimmed = fraction.replace(/0+$/, '');
    const decimals = trimmed.length < 2 ? fraction.slice(0, 2) : trimmed;
    return `${whole}.${decimals}`;
}
function formatPayableRateDate(value) {
    if (!value)
        return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match)
        return value;
    return `${match[3]}/${match[2]}/${match[1]}`;
}
function sortCurrencyDetailLines(lines) {
    return [...lines].sort((left, right) => {
        const byName = left.razon_social.localeCompare(right.razon_social, 'es', { sensitivity: 'base' });
        if (byName !== 0)
            return byName;
        return left.sort_date.localeCompare(right.sort_date);
    });
}
function toDetailDate(value) {
    if (!value)
        return { display: '', sort: '' };
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime()))
        return { display: '', sort: '' };
    return { display: (0, excel_export_util_1.formatExportDate)(date), sort: date.toISOString() };
}
function formatCalendarExportDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? '').trim());
    if (!match)
        return '';
    return `${match[3]}/${match[2]}/${match[1]}`;
}
function chunkIds(ids, size) {
    if (!ids.length)
        return [];
    const chunks = [];
    for (let index = 0; index < ids.length; index += size) {
        chunks.push(ids.slice(index, index + size));
    }
    return chunks;
}
function vendorInvoiceLabel(order) {
    let raw = order.vendor_invoice_numbers;
    if (typeof raw === 'string' && raw.trim()) {
        try {
            raw = JSON.parse(raw);
        }
        catch {
            raw = [raw];
        }
    }
    const numbers = Array.isArray(raw)
        ? raw.map((value) => String(value).trim()).filter(Boolean)
        : [];
    const unique = [...new Set(numbers)];
    if (unique.length)
        return unique.join(', ');
    return order.vendor_invoice_number?.trim() || 'Sin factura';
}
//# sourceMappingURL=accounting.service.js.map