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
var SalesOrderService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesOrderService = void 0;
const common_1 = require("@nestjs/common");
const control_desk_settings_service_1 = require("../../realtime/control-desk-settings.service");
const order_trip_util_1 = require("../utils/order-trip.util");
const live_complement_util_1 = require("../utils/live-complement.util");
const order_documents_util_1 = require("../../delivery-billing/utils/order-documents.util");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const uuid_1 = require("uuid");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const quotation_entity_1 = require("../../../entities/quotations/quotation.entity");
const sales_order_sale_scope_enum_1 = require("../../../entities/sales-orders/sales-order-sale-scope.enum");
const sales_order_pos_stage_enum_1 = require("../../../entities/sales-orders/sales-order-pos-stage.enum");
const sales_order_detail_entity_1 = require("../../../entities/sales-orders/sales-order-detail.entity");
const product_entity_1 = require("../../../entities/products/product.entity");
const product_item_kind_enum_1 = require("../../../entities/products/product-item-kind.enum");
const tenant_submodule_util_1 = require("../../rbac/utils/tenant-submodule.util");
const realtime_gateway_1 = require("../../realtime/realtime.gateway");
const sales_order_batch_allocation_entity_1 = require("../../../entities/sales-orders/sales-order-batch-allocation.entity");
const sales_order_payment_entity_1 = require("../../../entities/sales-orders/sales-order-payment.entity");
const sales_order_payment_document_entity_1 = require("../../../entities/sales-orders/sales-order-payment-document.entity");
const resolve_product_uom_util_1 = require("../../products/utils/resolve-product-uom.util");
const sales_order_change_message_util_1 = require("../utils/sales-order-change-message.util");
const sales_order_rules_util_1 = require("../utils/sales-order-rules.util");
const sales_order_clone_util_1 = require("../utils/sales-order-clone.util");
const customer_purchase_trend_util_1 = require("../../customers/utils/customer-purchase-trend.util");
const sales_order_list_stats_util_1 = require("../utils/sales-order-list-stats.util");
const grouped_invoice_util_1 = require("../../electronic-invoicing/utils/grouped-invoice.util");
const sales_order_operation_stats_util_1 = require("../utils/sales-order-operation-stats.util");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
const user_entity_1 = require("../../../entities/users/user.entity");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const customer_debt_ledger_service_1 = require("../../accounting/services/customer-debt-ledger.service");
const customer_credit_service_1 = require("../../customers/services/customer-credit.service");
const advance_credit_util_1 = require("../../customers/utils/advance-credit.util");
const credit_payment_util_1 = require("../../pos-shifts/utils/credit-payment.util");
const exchange_rate_service_1 = require("../../exchange-rate/exchange-rate.service");
const sales_order_currency_util_1 = require("../utils/sales-order-currency.util");
const s3_service_1 = require("../../../common/services/s3.service");
const public_invoice_code_util_1 = require("../../../common/utils/public-invoice-code.util");
const unit_amount_util_1 = require("../../../common/utils/unit-amount.util");
const fiscal_tax_policy_util_1 = require("../../billing/utils/fiscal-tax-policy.util");
const quoted_pricing_util_1 = require("../utils/quoted-pricing.util");
const current_delivery_util_1 = require("../utils/current-delivery.util");
const customer_change_util_1 = require("../utils/customer-change.util");
const sales_order_redelivery_entity_1 = require("../../../entities/sales-orders/sales-order-redelivery.entity");
const company_folio_util_1 = require("../../billing/utils/company-folio.util");
const sales_order_folio_service_1 = require("./sales-order-folio.service");
const sales_order_fulfillment_service_1 = require("./sales-order-fulfillment.service");
const sales_order_pdf_service_1 = require("./sales-order-pdf.service");
const sales_order_documents_service_1 = require("./sales-order-documents.service");
const sales_order_pos_receipt_service_1 = require("./sales-order-pos-receipt.service");
const pos_shifts_service_1 = require("../../pos-shifts/pos-shifts.service");
const product_discount_service_1 = require("../../products/product-discount.service");
const global_discount_service_1 = require("../../global-discounts/global-discount.service");
const product_discount_util_1 = require("../../products/utils/product-discount.util");
const global_discount_util_1 = require("../../global-discounts/utils/global-discount.util");
const sales_order_discount_mapper_1 = require("../mappers/sales-order-discount.mapper");
const pos_user_type_enum_1 = require("../../../entities/users/pos-user-type.enum");
const document_language_enum_1 = require("../../../common/enums/document-language.enum");
const pos_sale_collection_entity_1 = require("../../../entities/pos/pos-sale-collection.entity");
const pos_sale_collection_mapper_1 = require("../../pos-shifts/mappers/pos-sale-collection.mapper");
const walk_in_ticket_util_1 = require("../../pos-shifts/utils/walk-in-ticket.util");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const credit_note_util_1 = require("../utils/credit-note.util");
const electronic_invoice_entity_1 = require("../../../entities/electronic-invoicing/electronic-invoice.entity");
const sales_order_document_entity_1 = require("../../../entities/sales-orders/sales-order-document.entity");
const sales_order_downloads_util_1 = require("../utils/sales-order-downloads.util");
const advance_cfdi_service_1 = require("../../electronic-invoicing/services/advance-cfdi.service");
const quotation_collection_util_1 = require("../utils/quotation-collection.util");
const billing_branch_entity_1 = require("../../../entities/billing/billing-branch.entity");
const fiscal_configuration_entity_1 = require("../../../entities/billing/fiscal-configuration.entity");
const user_billing_branch_entity_1 = require("../../../entities/users/user-billing-branch.entity");
const sales_order_creation_settings_entity_1 = require("../../../entities/sales-orders/sales-order-creation-settings.entity");
const sales_order_creation_settings_util_1 = require("../utils/sales-order-creation-settings.util");
const warehouse_entity_1 = require("../../../entities/warehouse/warehouse.entity");
const control_desk_lifecycle_service_1 = require("../../warehouse-control/control-desk-lifecycle.service");
const warehouse_control_service_1 = require("../../warehouse-control/warehouse-control.service");
const sales_order_payment_display_util_1 = require("../utils/sales-order-payment-display.util");
const sale_scope_util_1 = require("../utils/sale-scope.util");
const sales_order_collection_channel_util_1 = require("../utils/sales-order-collection-channel.util");
const tenant_submodule_util_2 = require("../../rbac/utils/tenant-submodule.util");
const advances_pos_only_util_1 = require("../../billing/utils/advances-pos-only.util");
const EDITABLE_LINE_STATUSES = ['Creada', 'Reservada', 'En Selección'];
const LIVE_INVOICE_SQL = "stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(sat_status, '') <> 'Cancelado'";
let SalesOrderService = class SalesOrderService {
    static { SalesOrderService_1 = this; }
    soRepo;
    detailRepo;
    allocationRepo;
    folioService;
    fulfillmentService;
    dataSource;
    posShiftsService;
    productDiscountService;
    globalDiscountService;
    pdfService;
    documentsService;
    posReceiptService;
    s3Service;
    posCollectionRepo;
    paymentRepo;
    paymentDocumentRepo;
    userRepo;
    customerRepo;
    billingBranchRepo;
    warehouseRepo;
    electronicInvoiceService;
    advanceCfdi;
    controlDeskLifecycle;
    warehouseControlService;
    debtLedger;
    exchangeRateService;
    customerCreditService;
    realtime;
    processRules;
    logger = new common_1.Logger(SalesOrderService_1.name);
    static DOC_TYPE_DOCUMENTO_ORIGINAL = 1;
    static DOC_TYPE_NAME_ENTREGA = 'ENTREGA';
    static DOC_TYPE_NAMES_ENTREGA = ['ENTREGA', 'RECIBO'];
    constructor(soRepo, detailRepo, allocationRepo, folioService, fulfillmentService, dataSource, posShiftsService, productDiscountService, globalDiscountService, pdfService, documentsService, posReceiptService, s3Service, posCollectionRepo, paymentRepo, paymentDocumentRepo, userRepo, customerRepo, billingBranchRepo, warehouseRepo, electronicInvoiceService, advanceCfdi, controlDeskLifecycle, warehouseControlService, debtLedger, exchangeRateService, customerCreditService, realtime, processRules) {
        this.soRepo = soRepo;
        this.detailRepo = detailRepo;
        this.allocationRepo = allocationRepo;
        this.folioService = folioService;
        this.fulfillmentService = fulfillmentService;
        this.dataSource = dataSource;
        this.posShiftsService = posShiftsService;
        this.productDiscountService = productDiscountService;
        this.globalDiscountService = globalDiscountService;
        this.pdfService = pdfService;
        this.documentsService = documentsService;
        this.posReceiptService = posReceiptService;
        this.s3Service = s3Service;
        this.posCollectionRepo = posCollectionRepo;
        this.paymentRepo = paymentRepo;
        this.paymentDocumentRepo = paymentDocumentRepo;
        this.userRepo = userRepo;
        this.customerRepo = customerRepo;
        this.billingBranchRepo = billingBranchRepo;
        this.warehouseRepo = warehouseRepo;
        this.electronicInvoiceService = electronicInvoiceService;
        this.advanceCfdi = advanceCfdi;
        this.controlDeskLifecycle = controlDeskLifecycle;
        this.warehouseControlService = warehouseControlService;
        this.debtLedger = debtLedger;
        this.exchangeRateService = exchangeRateService;
        this.customerCreditService = customerCreditService;
        this.realtime = realtime;
        this.processRules = processRules;
    }
    async resolveDocumentCurrency(tenantId, dto, isPosSale) {
        if (isPosSale || (0, sales_order_currency_util_1.normalizeSalesOrderCurrency)(dto.currency) !== 'USD') {
            return { currency: 'MXN', exchangeRate: null };
        }
        const daily = await this.exchangeRateService.getDailyRate(tenantId);
        const rate = Number(daily?.exchange_rate ?? 0);
        if (!(rate > 0)) {
            throw new common_1.BadRequestException('No hay tipo de cambio. Captúralo antes de crear una orden en dólares.');
        }
        return { currency: 'USD', exchangeRate: Number(rate.toFixed(6)) };
    }
    async resolveWalkInTicketFields(tenantId, customerId, dto) {
        const customer = await this.customerRepo.findOne({
            where: { id: customerId, tenant_id: tenantId },
        });
        if (!customer || !(0, pos_sale_collection_mapper_1.isWalkInCustomer)(customer)) {
            return { walk_in_name: null, walk_in_rfc: null };
        }
        return {
            walk_in_name: (0, walk_in_ticket_util_1.normalizeWalkInName)(dto.walk_in_name),
            walk_in_rfc: (0, walk_in_ticket_util_1.normalizeWalkInRfc)(dto.walk_in_rfc),
        };
    }
    async deleteDocumentsByType(salesOrderId, documentTypeId) {
        const existingDocs = await this.documentsService.getDocuments(salesOrderId);
        for (const doc of existingDocs) {
            if (Number(doc.document_type_id) === Number(documentTypeId)) {
                await this.documentsService.deleteDocument(doc.id);
            }
        }
    }
    async deleteDocumentsByTypeNames(salesOrderId, typeNames) {
        const existingDocs = await this.documentsService.getDocuments(salesOrderId);
        for (const doc of existingDocs) {
            if (typeNames.includes(doc.document_type_name)) {
                await this.documentsService.deleteDocument(doc.id);
            }
        }
    }
    async loadOrderForPdf(id, tenantId) {
        return this.soRepo
            .createQueryBuilder('so')
            .where('so.id = :id AND so.tenant_id = :tenantId', { id, tenantId })
            .leftJoinAndSelect('so.fiscal_configuration', 'fiscal_config')
            .leftJoinAndSelect('so.billing_branch', 'billing_branch')
            .leftJoinAndSelect('so.warehouse', 'warehouse')
            .leftJoinAndSelect('warehouse.billing_branch', 'warehouse_branch')
            .leftJoinAndSelect('so.customer', 'customer')
            .leftJoinAndSelect('so.creator', 'creator')
            .leftJoinAndSelect('so.line_items', 'line_items')
            .leftJoinAndSelect('line_items.product', 'product')
            .leftJoinAndSelect('line_items.product_uom', 'product_uom')
            .leftJoinAndSelect('product_uom.uom', 'uom')
            .leftJoinAndSelect('so.global_discount', 'global_discount')
            .getOne();
    }
    async resolveSelfInvoiceForPdf(order) {
        try {
            const assigned = await this.posReceiptService.assignPublicInvoiceCode(order);
            return {
                code: assigned.code,
                url: assigned.url,
                soldAt: order.created_at ?? new Date(),
            };
        }
        catch (error) {
            this.logger.warn(`[PDF] Sin folio público para ${order.folio}: ${error}`);
            return undefined;
        }
    }
    async generateAndUploadPdf(salesOrderId, tenantId, userId, language = document_language_enum_1.DocumentLanguage.ES) {
        try {
            const fullOrder = await this.loadOrderForPdf(salesOrderId, tenantId);
            if (!fullOrder) {
                this.logger.error(`[PDF] Failed to load sales order: ${salesOrderId}`);
                return;
            }
            const pdfBuffer = await this.pdfService.generatePdf(fullOrder, language, {
                selfInvoice: await this.resolveSelfInvoiceForPdf(fullOrder),
            });
            const uploadResult = await this.pdfService.uploadPdfToS3(fullOrder, pdfBuffer, 'DOCUMENTO_ORIGINAL');
            await this.documentsService.uploadDocument(salesOrderId, SalesOrderService_1.DOC_TYPE_DOCUMENTO_ORIGINAL, `DOCUMENTO_ORIGINAL_${fullOrder.folio}_es.pdf`, uploadResult.s3Key, pdfBuffer.length, 'application/pdf', userId, language);
            await this.generateAndUploadDeliveryPdf(fullOrder, salesOrderId, userId, language);
        }
        catch (error) {
            this.logger.error('[PDF] Error in generateAndUploadPdf:', error);
        }
    }
    async generateAndUploadDeliveryPdf(fullOrder, salesOrderId, userId, language) {
        const deliveryTypeId = await this.documentsService.ensureDocumentType(SalesOrderService_1.DOC_TYPE_NAME_ENTREGA, 'Comprobante de entrega de la orden de venta');
        const pdfBuffer = await this.pdfService.generateDeliveryPdf(fullOrder, language);
        const uploadResult = await this.pdfService.uploadPdfToS3(fullOrder, pdfBuffer, SalesOrderService_1.DOC_TYPE_NAME_ENTREGA);
        await this.documentsService.uploadDocument(salesOrderId, deliveryTypeId, `ENTREGA_${fullOrder.folio}_${language}.pdf`, uploadResult.s3Key, pdfBuffer.length, 'application/pdf', userId, language);
    }
    resolveProductUom(qr, productId, providedUomId, tenantId) {
        return (0, resolve_product_uom_util_1.resolveProductUomForLine)(qr, productId, providedUomId, tenantId);
    }
    async resolveLineDiscountAmounts(tenantId, item, productUomId) {
        if (item.product_discount_id) {
            const discount = await this.productDiscountService.findByIdForOrder(item.product_discount_id, item.product_id, tenantId);
            (0, product_discount_util_1.assertProductDiscountApplicable)(discount, item.product_id, productUomId);
            const amounts = (0, product_discount_util_1.calculateProductDiscountLineAmounts)(item.unit_price, item.quantity, discount);
            return {
                ...amounts,
                product_discount_id: discount.id,
            };
        }
        const discount_pct = Number(item.discount_percentage || 0);
        const line_subtotal = Number(item.quantity) * Number(item.unit_price);
        const line_discount = (line_subtotal * discount_pct) / 100;
        return {
            discount_percentage: discount_pct,
            discount_unit: Number(item.quantity) > 0
                ? line_discount / Number(item.quantity)
                : (Number(item.unit_price) * discount_pct) / 100,
            line_discount,
            product_discount_id: null,
        };
    }
    async resolveGlobalDiscountAmounts(tenantId, globalDiscountId, netSubtotal) {
        if (!globalDiscountId) {
            return { global_discount_id: null, global_discount_amount: 0 };
        }
        const discount = await this.globalDiscountService.findByIdForOrder(globalDiscountId, tenantId);
        (0, global_discount_util_1.assertGlobalDiscountApplicable)(discount);
        return {
            global_discount_id: discount.id,
            global_discount_amount: (0, global_discount_util_1.calculateGlobalDiscountAmount)(netSubtotal, discount),
        };
    }
    computeOrderTotal(subtotal, lineDiscountTotal, globalDiscountAmount, ivaTotal, iepsTotal) {
        return Number((subtotal -
            lineDiscountTotal -
            globalDiscountAmount +
            ivaTotal +
            iepsTotal).toFixed(2));
    }
    async createWithSpecialOrders(dto, tenantId, userId) {
        const isPosSale = dto.sales_order_type === 'POS';
        const enabled = !isPosSale &&
            !!dto.line_items?.length &&
            (await (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.dataSource.query(sql, params), tenantId, tenant_submodule_util_1.SPECIAL_ORDERS_SUBMODULE));
        if (!enabled) {
            return this.create(dto, tenantId, userId);
        }
        const productIds = [...new Set(dto.line_items.map((item) => item.product_id))];
        const flagged = await this.dataSource.query(`SELECT id, name FROM products
        WHERE tenant_id = ? AND is_special_order = 1 AND id IN (${productIds.map(() => '?').join(',')})`, [tenantId, ...productIds]);
        const specialIds = new Set(flagged.map((row) => row.id));
        const special = dto.line_items.filter((item) => specialIds.has(item.product_id));
        if (!special.length) {
            return this.create(dto, tenantId, userId);
        }
        const regular = dto.line_items.filter((item) => !specialIds.has(item.product_id));
        let normal = null;
        if (regular.length) {
            normal = await this.create({ ...dto, line_items: regular }, tenantId, userId);
        }
        const note = normal
            ? `Sobre pedido de ${normal.folio}: productos que Compras consigue para este cliente.`
            : 'Sobre pedido: productos que Compras consigue para este cliente.';
        let specialOrder;
        try {
            specialOrder = await this.create({
                ...dto,
                line_items: special,
                notes: [note, dto.notes?.trim()].filter(Boolean).join('\n'),
            }, tenantId, userId, { specialOrder: { parentId: normal?.id ?? null } });
        }
        catch (err) {
            if (!normal)
                throw err;
            const reason = err instanceof Error ? err.message : '';
            throw new common_1.BadRequestException(`Se creó ${normal.folio} con los productos normales, pero no la orden Sobre pedido${reason ? `: ${reason}` : ''}. Créala aparte.`);
        }
        const names = [...new Set(flagged.map((row) => row.name))];
        this.notifySpecialOrderSale(tenantId, specialOrder, names);
        const main = normal ?? specialOrder;
        return Object.assign(main, {
            special_order: normal ? { id: specialOrder.id, folio: specialOrder.folio } : null,
        });
    }
    notifySpecialOrderSale(tenantId, order, products) {
        try {
            this.realtime.emitToTenant(tenantId, 'special-order:sold', {
                id: order.id,
                folio: order.folio,
                products: products.slice(0, 5),
            });
        }
        catch (err) {
            this.logger.warn(`No se pudo avisar la orden sobre pedido ${order.folio}: ${err.message}`);
        }
    }
    async pendingSpecialOrderSales(tenantId) {
        const enabled = await (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.dataSource.query(sql, params), tenantId, tenant_submodule_util_1.SPECIAL_ORDERS_SUBMODULE);
        if (!enabled)
            return { count: 0, data: [] };
        const rows = await this.dataSource.query(`SELECT so.id, so.folio, so.created_at, so.expected_delivery_date, so.general_status,
              parent.folio AS parent_folio,
              COALESCE(NULLIF(c.company_name, ''), c.name) AS customer_name,
              p.name AS product_name, p.sku AS product_sku, d.quantity, u.name AS uom_name
         FROM inv_s_sales_orders so
         JOIN inv_s_sales_order_details d ON d.sales_order_id = so.id
         JOIN products p ON p.id = d.product_id
         LEFT JOIN inv_s_sales_orders parent ON parent.id = so.special_order_parent_id
         LEFT JOIN customers c ON c.id = so.customer_id
         LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE so.tenant_id = ? AND so.is_special_order = 1 AND so.special_order_purchased_at IS NULL
          AND so.general_status <> 'Cancelada'
        ORDER BY so.created_at DESC
        LIMIT 500`, [tenantId]);
        const orders = new Map();
        for (const row of rows) {
            const id = String(row.id);
            if (!orders.has(id)) {
                orders.set(id, {
                    id,
                    folio: row.folio,
                    parent_folio: row.parent_folio ?? null,
                    customer_name: row.customer_name ?? null,
                    created_at: row.created_at,
                    expected_delivery_date: row.expected_delivery_date ?? null,
                    general_status: row.general_status,
                    lines: [],
                });
            }
            orders.get(id).lines.push({
                product_name: row.product_name,
                product_sku: row.product_sku,
                quantity: Number(row.quantity) || 0,
                uom_name: row.uom_name ?? null,
            });
        }
        const data = [...orders.values()];
        return { count: data.length, data };
    }
    async markSpecialOrderPurchased(id, tenantId, userId) {
        const result = await this.soRepo.update({ id, tenant_id: tenantId, is_special_order: true }, { special_order_purchased_at: new Date(), special_order_purchased_by: userId });
        if (!result.affected) {
            throw new common_1.NotFoundException('Orden sobre pedido no encontrada');
        }
        this.realtime.emitToTenant(tenantId, 'special-order:purchased', { id });
        return { ok: true };
    }
    async create(dto, tenantId, userId, options) {
        const isPosSale = dto.sales_order_type === 'POS';
        const fromQuotation = options?.fromQuotation === true;
        const holdAvailable = options?.holdAvailable === true;
        let posDailyShiftId = null;
        let paymentStatus = dto.payment_status || 'Pendiente';
        let collectedByUserId = null;
        let posQueued = false;
        const customerId = await this.resolveSalesOrderCustomerId(tenantId, dto.customer_id, isPosSale);
        if (!dto.line_items?.length)
            throw new common_1.BadRequestException('Agrega al menos un producto a la orden.');
        if (!fromQuotation)
            await this.assertLineQuantities(tenantId, dto.line_items, isPosSale);
        await this.applyCreationDefaults(tenantId, dto, isPosSale);
        const location = await this.resolveSalesOrderLocation(tenantId, dto, isPosSale, userId);
        if (isPosSale && !dto.seller_user_id) {
            throw new common_1.BadRequestException('Las ventas POS requieren seller_user_id');
        }
        const sellerUserId = isPosSale ? dto.seller_user_id : (dto.seller_user_id ?? userId);
        const assignedSellerUserId = await this.resolveAssignedSellerUserId(tenantId, customerId, sellerUserId, dto.assigned_seller_user_id, { allowWithoutPosCode: options?.allowAssignedSellerWithoutPosCode === true });
        if (isPosSale && !fromQuotation) {
            await this.posShiftsService.assertPosWarehouseForTerminal(tenantId, userId, location.warehouseId, location.billingBranchId ?? undefined);
            const { shift, terminalUser, queued } = await this.posShiftsService.resolvePosSaleContext(tenantId, userId, sellerUserId, dto.pos_daily_shift_id, location.billingBranchId ?? undefined);
            posQueued = queued;
            posDailyShiftId = shift?.id ?? null;
            if (!(0, pos_user_type_enum_1.canPosCollect)(terminalUser.pos_user_type)) {
                paymentStatus = 'Pendiente';
            }
            else if (paymentStatus === 'Pagado') {
                collectedByUserId = userId;
            }
        }
        if (isPosSale && fromQuotation) {
            paymentStatus = 'Pendiente';
            const caja = await this.posShiftsService.resolveBranchCajaShift(tenantId, location.billingBranchId);
            if (!caja.shift || caja.queued) {
                throw new common_1.BadRequestException('No hay corte abierto en la sucursal. Crea la orden sin cobro y envíala a cobranza cuando abran el corte.');
            }
            posQueued = false;
            posDailyShiftId = caja.shift.id;
        }
        const documentCurrency = await this.resolveDocumentCurrency(tenantId, dto, isPosSale);
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const folio = await this.folioService.generateFolio(tenantId, location.fiscalConfigurationId);
            const salesOrderType = dto.sales_order_type || 'MANUAL';
            const saleScope = (0, sale_scope_util_1.resolveSaleScope)(dto.sale_scope, isPosSale, (0, sale_scope_util_1.hasFreightLines)(dto.line_items));
            const lineKinds = await this.loadProductKinds(qr, dto.line_items.map((item) => item.product_id));
            this.assertLineItemsMatchSaleScope(dto.line_items, saleScope, lineKinds);
            const hasGoodsLines = [...lineKinds.values()].some((kind) => kind === product_item_kind_enum_1.ProductItemKind.Goods);
            const requiresSelectionAssembly = !isPosSale &&
                salesOrderType === 'MANUAL' &&
                saleScope !== sales_order_sale_scope_enum_1.SalesOrderSaleScope.Services &&
                hasGoodsLines &&
                !!dto.requires_selection_assembly;
            const initialStatus = 'Creada';
            const so = qr.manager.create(sales_order_entity_1.SalesOrder, {
                id: (0, uuid_1.v4)(),
                tenant_id: tenantId,
                folio,
                fiscal_configuration_id: location.fiscalConfigurationId,
                billing_branch_id: location.billingBranchId,
                warehouse_id: location.warehouseId,
                customer_id: customerId,
                expected_delivery_date: new Date(dto.expected_delivery_date || (0, sales_order_creation_settings_util_1.resolveDeliveryDateDefault)('today')),
                expected_delivery_time: dto.expected_delivery_time || null,
                created_with_ai: dto.created_with_ai === true,
                sales_order_type: salesOrderType,
                fiscal_razon_social: dto.fiscal_razon_social,
                payment_status: paymentStatus,
                general_status: initialStatus,
                notes: dto.notes,
                ...(await this.resolveWalkInTicketFields(tenantId, customerId, dto)),
                sale_scope: saleScope,
                currency: documentCurrency.currency,
                exchange_rate: documentCurrency.exchangeRate,
                requires_selection_assembly: requiresSelectionAssembly,
                for_shipping: !!dto.for_shipping,
                delivery_document: dto.delivery_document ?? null,
                delivery_payment: dto.delivery_payment ?? null,
                created_by: userId,
                terminal_user_id: isPosSale ? userId : null,
                seller_user_id: sellerUserId,
                assigned_seller_user_id: assignedSellerUserId,
                pos_daily_shift_id: isPosSale ? posDailyShiftId : null,
                pos_stage: isPosSale
                    ? holdAvailable
                        ? sales_order_pos_stage_enum_1.SalesOrderPosStage.Ventas
                        : sales_order_pos_stage_enum_1.SalesOrderPosStage.Caja
                    : null,
                collected_by_user_id: collectedByUserId,
            });
            const savedSO = await qr.manager.save(sales_order_entity_1.SalesOrder, so);
            const savedDetails = [];
            let subtotal = 0, iva_total = 0, ieps_total = 0, discount_total = 0;
            const taxPolicy = await (0, fiscal_tax_policy_util_1.loadFiscalTaxPolicy)(qr.manager, dto.fiscal_configuration_id, tenantId);
            for (const item of dto.line_items) {
                const productUomRow = await this.resolveProductUom(qr, item.product_id, item.product_uom_id, tenantId);
                const discountAmounts = fromQuotation
                    ? (0, quoted_pricing_util_1.quotedLineDiscountAmounts)(item)
                    : await this.resolveLineDiscountAmounts(tenantId, item, productUomRow.id);
                const line_subtotal = Number(item.quantity) * (0, quoted_pricing_util_1.quotedUnitPrice)(item.unit_price);
                const line_discount = discountAmounts.line_discount;
                const taxable_subtotal = Math.max(line_subtotal - line_discount, 0);
                const taxes = (0, fiscal_tax_policy_util_1.clampTaxPercentages)(Number(item.iva_percentage || 0), Number(item.ieps_percentage || 0), taxPolicy);
                const iva_pct = taxes.ivaPercentage;
                const ieps_pct = taxes.iepsPercentage;
                const line_iva = (taxable_subtotal * iva_pct) / 100;
                const line_ieps = (taxable_subtotal * ieps_pct) / 100;
                const [baseUomRow] = await qr.manager.query(`SELECT pu.uom_catalog_id FROM product_uoms pu
           WHERE pu.product_id = ? AND pu.is_base = 1 LIMIT 1`, [item.product_id]);
                if (!baseUomRow) {
                    throw new common_1.BadRequestException(`UOM base no encontrado para producto: ${item.product_id}`);
                }
                const factor = productUomRow.factor || 1;
                const qty_base = productUomRow.is_base
                    ? Number(item.quantity)
                    : Number((Number(item.quantity) * factor).toFixed(3));
                const detail = qr.manager.create(sales_order_detail_entity_1.SalesOrderDetail, {
                    id: (0, uuid_1.v4)(),
                    sales_order_id: savedSO.id,
                    product_id: item.product_id,
                    product_uom_id: productUomRow.id,
                    custom_description: item.custom_description?.trim() || null,
                    notes: item.notes?.trim() || null,
                    measure: item.measure ? Number(item.measure) : null,
                    freight_list_id: item.freight_list_id ?? null,
                    quantity: item.quantity,
                    quantity_base_uom: qty_base,
                    base_uom_id: baseUomRow.uom_catalog_id,
                    unit_price: (0, quoted_pricing_util_1.quotedUnitPrice)(item.unit_price),
                    discount_percentage: discountAmounts.discount_percentage,
                    discount_unit: discountAmounts.discount_unit,
                    product_discount_id: discountAmounts.product_discount_id,
                    iva_percentage: iva_pct,
                    iva_unit: Number(item.quantity) > 0
                        ? line_iva / Number(item.quantity)
                        : (Math.max(Number(item.unit_price) - discountAmounts.discount_unit, 0) * iva_pct) / 100,
                    ieps_percentage: ieps_pct,
                    ieps_unit: Number(item.quantity) > 0
                        ? line_ieps / Number(item.quantity)
                        : (Math.max(Number(item.unit_price) - discountAmounts.discount_unit, 0) * ieps_pct) / 100,
                    created_by: userId,
                });
                await qr.manager.save(sales_order_detail_entity_1.SalesOrderDetail, detail);
                savedDetails.push(detail);
                subtotal += line_subtotal;
                discount_total += line_discount;
                iva_total += line_iva;
                ieps_total += line_ieps;
            }
            savedSO.subtotal = subtotal;
            savedSO.discount_total = discount_total;
            const globalDiscountAmounts = fromQuotation
                ? {
                    global_discount_id: dto.global_discount_id ?? null,
                    global_discount_amount: (0, quoted_pricing_util_1.quotedGlobalDiscountAmount)(options?.quotedGlobalDiscountAmount),
                }
                : await this.resolveGlobalDiscountAmounts(tenantId, dto.global_discount_id, subtotal - discount_total);
            savedSO.global_discount_id = globalDiscountAmounts.global_discount_id;
            savedSO.global_discount_amount = globalDiscountAmounts.global_discount_amount;
            savedSO.iva_total = iva_total;
            savedSO.ieps_total = ieps_total;
            savedSO.total = this.computeOrderTotal(subtotal, discount_total, globalDiscountAmounts.global_discount_amount, iva_total, ieps_total);
            await qr.manager.save(sales_order_entity_1.SalesOrder, savedSO);
            if (requiresSelectionAssembly) {
                const fullyHeld = await this.holdAvailableLines(qr, savedSO, savedDetails, userId);
                savedSO.general_status = fullyHeld ? 'Reservada' : 'Creada';
                await qr.manager.save(sales_order_entity_1.SalesOrder, savedSO);
                if (fullyHeld) {
                    await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
                        tenantId,
                        userId,
                        salesOrder: savedSO,
                        details: savedDetails,
                        requiresSelection: true,
                    });
                }
            }
            else if (salesOrderType === 'POS' && holdAvailable) {
                const fullyHeld = await this.holdAvailableLines(qr, savedSO, savedDetails, userId);
                savedSO.general_status = fullyHeld ? 'Surtida' : 'Creada';
                savedSO.pos_stage = sales_order_pos_stage_enum_1.SalesOrderPosStage.Ventas;
                await qr.manager.save(sales_order_entity_1.SalesOrder, savedSO);
            }
            else if (salesOrderType === 'POS') {
                await this.fulfillOrderLines(qr, savedSO.id, this.allocationScope(savedSO), savedDetails, userId);
                savedSO.general_status = posQueued ? 'En cola' : 'Surtida';
                await qr.manager.save(sales_order_entity_1.SalesOrder, savedSO);
                this.logger.log(`POS sales order ${folio} auto-fulfilled by user ${userId}`);
            }
            else if (!options?.specialOrder) {
                await this.holdManualInventoryIfNeeded(qr, savedSO, savedDetails, userId);
            }
            if (options?.specialOrder) {
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id: savedSO.id }, { is_special_order: true, special_order_parent_id: options.specialOrder.parentId });
            }
            await qr.manager.update(sales_order_entity_1.SalesOrder, { id: savedSO.id }, {
                customer_id: customerId,
                ...(await this.resolveWalkInTicketFields(tenantId, customerId, dto)),
            });
            await qr.commitTransaction();
            if (!isPosSale && paymentStatus === 'Pendiente' && !fromQuotation) {
                await this.captureDebtQuietly(this.debtLedger.captureCharge({
                    tenantId,
                    salesOrderId: savedSO.id,
                    userId,
                }), `cargo ${folio}`);
            }
            this.generateAndUploadPdf(savedSO.id, tenantId, userId).catch((err) => {
                this.logger.error('[PDF] Error in async PDF generation:', err);
            });
            const created = await this.findOne(savedSO.id, tenantId);
            if (created.sales_order_type === 'POS' &&
                created.pos_stage === sales_order_pos_stage_enum_1.SalesOrderPosStage.Caja &&
                created.general_status === 'Surtida' &&
                created.payment_status === 'Pendiente') {
                this.posShiftsService.notifyCajaArrived({
                    tenantId,
                    branchId: created.billing_branch_id,
                    id: created.id,
                    kind: 'sale',
                    folio: created.folio,
                });
            }
            return created;
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async replacePosCart(orderId, dto, tenantId, userId, options) {
        if (!dto.line_items?.length) {
            throw new common_1.BadRequestException('La orden debe tener al menos un producto');
        }
        await this.assertLineQuantities(tenantId, dto.line_items, true);
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const so = await qr.manager.findOne(sales_order_entity_1.SalesOrder, {
                where: { id: orderId, tenant_id: tenantId },
                relations: [
                    'line_items',
                    'line_items.batch_allocations',
                    'warehouse',
                ],
            });
            if (!so) {
                throw new common_1.NotFoundException('Orden de venta no encontrada');
            }
            if (so.sales_order_type !== 'POS') {
                throw new common_1.BadRequestException('Solo se puede editar el carrito de una orden POS');
            }
            if (so.pos_stage !== sales_order_pos_stage_enum_1.SalesOrderPosStage.Ventas) {
                throw new common_1.BadRequestException('La orden no está en ventas. Caja debe regresarla antes de editar productos.');
            }
            if (so.payment_status !== 'Pendiente' || so.general_status === 'Cancelada') {
                throw new common_1.BadRequestException('La orden ya no se puede editar en ventas');
            }
            const previousStatus = so.general_status;
            const allocations = (so.line_items ?? []).flatMap((line) => line.batch_allocations ?? []);
            if (allocations.length) {
                await this.fulfillmentService.releaseAllocations(allocations, qr.manager);
            }
            if (so.line_items?.length) {
                const lineIds = so.line_items.map((line) => line.id);
                await qr.manager.delete(sales_order_batch_allocation_entity_1.SalesOrderBatchAllocation, {
                    sales_order_detail_id: (0, typeorm_2.In)(lineIds),
                });
                await qr.manager.delete(sales_order_detail_entity_1.SalesOrderDetail, { sales_order_id: so.id });
            }
            so.line_items = [];
            const customerId = dto.customer_id ??
                (await this.posShiftsService.resolveWalkInCustomerId(tenantId));
            const customer = await qr.manager.findOne(customer_entity_1.Customer, {
                where: { id: customerId, tenant_id: tenantId },
            });
            if (!customer) {
                throw new common_1.BadRequestException('Cliente no válido');
            }
            so.customer_id = customerId;
            const lineKinds = await this.loadProductKinds(qr, dto.line_items.map((item) => item.product_id));
            const saleScope = (0, sale_scope_util_1.resolveSaleScope)(so.sale_scope, true, (0, sale_scope_util_1.hasFreightLines)(dto.line_items));
            this.assertLineItemsMatchSaleScope(dto.line_items, saleScope, lineKinds);
            const savedDetails = await this.insertSalesOrderLineItems(qr, so.id, dto.line_items, userId, tenantId, so.fiscal_configuration_id);
            so.global_discount_id = dto.global_discount_id ?? null;
            so.updated_by = userId;
            const walkInTicket = (0, pos_sale_collection_mapper_1.isWalkInCustomer)(customer)
                ? {
                    walk_in_name: (0, walk_in_ticket_util_1.normalizeWalkInName)(dto.walk_in_name),
                    walk_in_rfc: (0, walk_in_ticket_util_1.normalizeWalkInRfc)(dto.walk_in_rfc),
                }
                : { walk_in_name: null, walk_in_rfc: null };
            await qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id }, {
                customer_id: customerId,
                sale_scope: saleScope,
                global_discount_id: so.global_discount_id,
                updated_by: userId,
                ...walkInTicket,
                ...(dto.for_shipping !== undefined ? { for_shipping: !!dto.for_shipping } : {}),
                ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
            });
            await this.recomputeTotals(qr, so.id, tenantId, userId);
            if (options?.holdAvailable) {
                const fullyHeld = await this.holdAvailableLines(qr, so, savedDetails, userId);
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id }, { general_status: fullyHeld ? 'Surtida' : 'Creada', updated_by: userId });
            }
            else {
                await this.fulfillOrderLines(qr, so.id, this.allocationScope(so), savedDetails, userId, undefined, true);
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id }, { general_status: previousStatus, updated_by: userId });
            }
            await qr.commitTransaction();
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
        this.regenerateDocumentoOriginalPreservingLanguage(orderId, tenantId, userId).catch((err) => {
            this.logger.error('[PDF] Error regenerating DOCUMENTO_ORIGINAL after POS cart replace:', err);
        });
        return this.findOne(orderId, tenantId);
    }
    async findAll(tenantId, filters, options) {
        const { sort_by = 'created_at', sort_order = 'DESC' } = filters;
        const pageNum = Math.max(1, Math.trunc(Number(filters.page) || 1));
        const limitNum = Math.min(100, Math.max(1, Math.trunc(Number(filters.limit) || 20)));
        const qb = this.soRepo
            .createQueryBuilder('so')
            .where('so.tenant_id = :tenantId', { tenantId });
        this.applyListFilters(qb, filters);
        const statsPromise = options?.includeStats
            ? this.getListStats(tenantId, filters)
            : Promise.resolve(undefined);
        const total = Number(await qb.clone().getCount()) || 0;
        const totalPages = total > 0 ? Math.ceil(total / limitNum) : 0;
        const sortCol = sort_by === 'total' ? 'so.total' : sort_by === 'folio' ? 'so.folio' : 'so.created_at';
        const idRows = await qb
            .clone()
            .select('so.id', 'id')
            .orderBy(sortCol, sort_order)
            .addOrderBy('so.id', 'DESC')
            .offset((pageNum - 1) * limitNum)
            .limit(limitNum)
            .getRawMany();
        const ids = [];
        const seen = new Set();
        for (const row of idRows) {
            const id = row.id ?? row.so_id;
            if (!id || seen.has(id))
                continue;
            seen.add(id);
            ids.push(id);
        }
        let rows = [];
        if (ids.length) {
            const loaded = await this.soRepo
                .createQueryBuilder('so')
                .leftJoinAndSelect('so.customer', 'customer')
                .leftJoinAndSelect('so.fiscal_configuration', 'fiscal_configuration')
                .leftJoinAndSelect('so.billing_branch', 'billing_branch')
                .leftJoinAndSelect('so.warehouse', 'warehouse')
                .where('so.tenant_id = :tenantId', { tenantId })
                .andWhere('so.id IN (:...ids)', { ids })
                .getMany();
            const byId = new Map(loaded.map((so) => [so.id, so]));
            rows = ids
                .map((id) => byId.get(id))
                .filter((so) => !!so);
        }
        const paymentByOrderId = await this.getPaymentDisplayByOrderIds(tenantId, rows);
        const orderIds = rows.map((so) => so.id);
        const downloadsByOrder = filters.with_downloads
            ? await this.loadOrderDownloads(tenantId, orderIds)
            : null;
        const invoiceByOrder = downloadsByOrder
            ? null
            : await this.loadOrderInvoiceShortcuts(tenantId, orderIds);
        const stats = await statsPromise;
        const { billing_before_departure } = await this.processRules.get(tenantId);
        const documentsByOrder = billing_before_departure
            ? await (0, order_documents_util_1.loadOrderDocuments)(this.dataSource, tenantId, orderIds)
            : null;
        return {
            ...(stats ? { stats } : {}),
            data: rows.map((so) => {
                const paymentInfo = paymentByOrderId.get(so.id);
                const paymentDisplay = paymentInfo?.display ??
                    (0, sales_order_payment_display_util_1.buildSalesOrderPaymentDisplay)({ isCredit: !!so.is_credit });
                const customerSummary = (0, pos_sale_collection_mapper_1.mapPosCustomer)(so.customer);
                return {
                    ...this.mapOrderLocation(so),
                    customer_display_name: customerSummary?.display_name ?? (0, pos_sale_collection_mapper_1.formatCustomerDisplayName)(so.customer),
                    customer_summary: customerSummary,
                    payment_method: paymentDisplay.payment_method,
                    payment_method_label: paymentDisplay.payment_method_label,
                    payment_breakdown_label: paymentDisplay.payment_breakdown_label,
                    payment_display: paymentDisplay,
                    collection_channel: paymentInfo?.collection_channel ?? null,
                    collection_channel_label: paymentInfo?.collection_channel_label ?? null,
                    ...(downloadsByOrder
                        ? { downloads: downloadsByOrder.get(so.id) ?? (0, sales_order_downloads_util_1.emptyOrderDownloads)() }
                        : { invoice: invoiceByOrder?.get(so.id) ?? null }),
                    ...(documentsByOrder ? { document_folios: (documentsByOrder.get(so.id) ?? []).map((item) => item.folio) } : {}),
                };
            }),
            total,
            page: pageNum,
            limit: limitNum,
            totalPages,
            hasNext: pageNum < totalPages,
            hasPrev: pageNum > 1,
        };
    }
    async getSalesTrend(tenantId, filters) {
        const windowFrom = new Date((0, customer_purchase_trend_util_1.rollingWindowStart)().getTime() - 24 * 60 * 60 * 1000);
        const requestedFrom = filters.created_from ? new Date(filters.created_from) : null;
        const from = requestedFrom && !Number.isNaN(requestedFrom.getTime()) && requestedFrom > windowFrom
            ? requestedFrom
            : windowFrom;
        const qb = this.soRepo
            .createQueryBuilder('so')
            .select('so.created_at', 'created_at')
            .addSelect('so.total', 'total')
            .where('so.tenant_id = :tenantId', { tenantId });
        this.applyListFilters(qb, { ...filters, created_from: from.toISOString() });
        const rows = await qb.getRawMany();
        return {
            currency: 'MXN',
            ...(0, customer_purchase_trend_util_1.buildPurchaseTrend)(rows),
        };
    }
    async getOperationStats(tenantId, filters) {
        const query = this.soRepo.createQueryBuilder('so').where('so.tenant_id = :tenantId', { tenantId });
        this.applyListFilters(query, { ...filters, general_status: undefined, focus: undefined });
        const rows = await query
            .andWhere("so.general_status <> 'Cancelada'")
            .select('so.general_status', 'general_status')
            .addSelect('(so.expected_delivery_date = :today)', 'is_today')
            .addSelect('(so.expected_delivery_date < :today)', 'is_late')
            .addSelect('COUNT(so.id)', 'cnt')
            .setParameter('today', (0, sales_order_operation_stats_util_1.operationToday)())
            .groupBy('so.general_status')
            .addGroupBy('is_today')
            .addGroupBy('is_late')
            .getRawMany();
        return (0, sales_order_operation_stats_util_1.buildOperationStats)(rows);
    }
    async getListStats(tenantId, filters) {
        const query = this.soRepo
            .createQueryBuilder('so')
            .where('so.tenant_id = :tenantId', { tenantId });
        this.applyListFilters(query, filters);
        const rows = await query
            .select("COALESCE(so.currency, 'MXN')", 'currency')
            .addSelect('so.general_status', 'general_status')
            .addSelect('so.payment_status', 'payment_status')
            .addSelect('COUNT(so.id)', 'cnt')
            .addSelect('COALESCE(SUM(so.total), 0)', 'amount')
            .groupBy("COALESCE(so.currency, 'MXN')")
            .addGroupBy('so.general_status')
            .addGroupBy('so.payment_status')
            .getRawMany();
        return (0, sales_order_list_stats_util_1.buildSalesOrderListStats)(rows);
    }
    applyListFilters(qb, filters) {
        const { search, general_status, payment_status, exclude_paid, has_advance, is_credit, sales_order_type, sale_scope, collection_channel, fiscal_configuration_id, billing_branch_id, customer_id, customer_razon, created_from, created_to, invoiced, with_ai, remission, document_kind, focus, } = filters;
        if (search) {
            const uuidTerm = search.trim();
            const uuidSql = /^[0-9a-f-]{6,36}$/i.test(uuidTerm)
                ? `
          OR EXISTS (
            SELECT 1 FROM electronic_invoices ei
            WHERE ei.tenant_id = so.tenant_id AND ei.uuid LIKE :uuidLike
              AND ((ei.source_module = 'sales_orders' AND ei.source_id = so.id)
                OR (ei.source_module = 'quotations' AND ei.source_id = so.converted_from_quotation_id))
          )
          OR EXISTS (
            SELECT 1 FROM global_invoice_orders gio
            INNER JOIN global_invoices gi ON gi.id = gio.global_invoice_id
            INNER JOIN electronic_invoices gei ON gei.id = gi.electronic_invoice_id
            WHERE gio.sales_order_id = so.id AND gei.uuid LIKE :uuidLike
          )
          OR EXISTS (
            SELECT 1 FROM electronic_invoice_orders eio
            INNER JOIN electronic_invoices rei ON rei.id = eio.electronic_invoice_id
            WHERE eio.sales_order_id = so.id AND rei.uuid LIKE :uuidLike
          )`
                : '';
            const [, documentKind, documentNumber] = /^(RE|CN|CR|N)-?(\d{1,9})$/i.exec(uuidTerm) ?? [];
            const documentSql = documentKind
                ? ` OR EXISTS (SELECT 1 FROM order_documents od WHERE od.tenant_id = so.tenant_id AND od.sales_order_id = so.id
            AND od.kind = :odKind AND od.number = :odNumber)`
                : '';
            qb.leftJoin('so.customer', 'customer').andWhere(`(so.folio LIKE :s${uuidSql}${documentSql}
          OR so.walk_in_name LIKE :s
          OR so.walk_in_rfc LIKE :s
          OR so.walk_in_phone LIKE :s
          OR customer.name LIKE :s
          OR customer.lastname LIKE :s
          OR customer.company_name LIKE :s
          OR customer.fiscal_razon_social LIKE :s
          OR customer.fiscal_rfc LIKE :s
          OR customer.email LIKE :s
          OR customer.phone LIKE :s
          OR customer.additional_name LIKE :s
          OR customer.additional_phone LIKE :s
          OR CONCAT(customer.name, ' ', COALESCE(customer.lastname, '')) LIKE :s)`, { s: `%${search}%`, uuidLike: `%${uuidTerm}%`, odKind: documentKind?.toUpperCase(), odNumber: Number(documentNumber) || 0 });
        }
        if (general_status?.length) {
            if (general_status.length === 1) {
                qb.andWhere('so.general_status = :general_status', {
                    general_status: general_status[0],
                });
            }
            else {
                qb.andWhere('so.general_status IN (:...general_statuses)', {
                    general_statuses: general_status,
                });
            }
        }
        if (payment_status)
            qb.andWhere('so.payment_status = :payment_status', { payment_status });
        if (exclude_paid)
            qb.andWhere("so.payment_status != 'Pagado'");
        if (has_advance) {
            qb.andWhere(`(so.advance_invoice_id IS NOT NULL OR EXISTS (
          SELECT 1 FROM inv_s_quotations adv_q
          WHERE adv_q.id = so.converted_from_quotation_id
            AND adv_q.tenant_id = so.tenant_id
            AND COALESCE(adv_q.advance_requested_total, 0) > 0.009
        ))`);
        }
        if (typeof is_credit === 'boolean') {
            qb.andWhere('so.is_credit = :is_credit', { is_credit });
        }
        if (sales_order_type)
            qb.andWhere('so.sales_order_type = :sales_order_type', { sales_order_type });
        if (sale_scope)
            qb.andWhere('so.sale_scope = :sale_scope', { sale_scope });
        (0, sales_order_collection_channel_util_1.applySalesOrderCollectionChannelFilter)(qb, 'so', collection_channel);
        if (fiscal_configuration_id) {
            qb.andWhere('so.fiscal_configuration_id = :fiscal_configuration_id', {
                fiscal_configuration_id,
            });
        }
        if (billing_branch_id) {
            qb.leftJoin('so.warehouse', 'warehouse').andWhere('(so.billing_branch_id = :billing_branch_id OR (so.billing_branch_id IS NULL AND warehouse.billing_branch_id = :billing_branch_id))', { billing_branch_id });
        }
        if (typeof invoiced === 'boolean') {
            qb.andWhere(`${invoiced ? '' : 'NOT '}(EXISTS (
          SELECT 1 FROM electronic_invoices inv_f
          WHERE inv_f.tenant_id = so.tenant_id AND inv_f.source_module = 'sales_orders' AND inv_f.source_id = so.id
            AND inv_f.tipo_comprobante = 'I' AND inv_f.${LIVE_INVOICE_SQL.replace('COALESCE(sat_status', 'COALESCE(inv_f.sat_status')}
        ) OR EXISTS (
          SELECT 1 FROM electronic_invoice_orders eio_f
          INNER JOIN electronic_invoices inv_f ON inv_f.id = eio_f.electronic_invoice_id
          WHERE eio_f.tenant_id = so.tenant_id AND eio_f.sales_order_id = so.id AND inv_f.${LIVE_INVOICE_SQL.replace('COALESCE(sat_status', 'COALESCE(inv_f.sat_status')}
        ) OR EXISTS (
          SELECT 1 FROM global_invoice_orders gio_f
          INNER JOIN global_invoices gi_f ON gi_f.id = gio_f.global_invoice_id AND gi_f.status IN ('pending', 'active')
          WHERE gio_f.sales_order_id = so.id
        ))`);
        }
        if (remission) {
            qb.andWhere('so.customer_id IN (SELECT rc.id FROM customers rc WHERE rc.tenant_id = so.tenant_id AND rc.uses_remissions = 1)');
        }
        if (document_kind) {
            qb.andWhere(`EXISTS (SELECT 1 FROM order_documents od LEFT JOIN electronic_invoices odi ON odi.id = od.electronic_invoice_id
          WHERE od.tenant_id = so.tenant_id AND od.sales_order_id = so.id AND od.kind = :document_kind AND od.cancelled_at IS NULL
            AND (odi.id IS NULL OR (odi.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(odi.sat_status, '') <> 'Cancelado')))`, { document_kind });
        }
        if (typeof with_ai === 'boolean')
            qb.andWhere('so.created_with_ai = :with_ai', { with_ai });
        if (focus) {
            const condition = (0, sales_order_operation_stats_util_1.salesOrderFocusFilter)(focus, (0, sales_order_operation_stats_util_1.operationToday)());
            qb.andWhere(condition.sql, condition.params);
        }
        if (customer_id)
            qb.andWhere('so.customer_id = :customer_id', { customer_id });
        if (customer_razon?.trim()) {
            qb.andWhere('so.customer_id IN (SELECT zc.id FROM customers zc WHERE zc.tenant_id = so.tenant_id AND TRIM(zc.fiscal_razon_social) = :customer_razon)', { customer_razon: customer_razon.trim() });
        }
        if (created_from)
            qb.andWhere('so.created_at >= :created_from', { created_from: new Date(created_from) });
        if (created_to)
            qb.andWhere('so.created_at <= :created_to', { created_to: new Date(created_to) });
    }
    async loadOrderInvoiceShortcuts(tenantId, orderIds) {
        if (!orderIds.length)
            return new Map();
        const links = await (0, grouped_invoice_util_1.loadGroupedInvoiceLinks)(this.dataSource.manager, tenantId, orderIds);
        const found = await this.dataSource.getRepository(electronic_invoice_entity_1.ElectronicInvoice).find({
            where: [
                { tenant_id: tenantId, source_module: 'sales_orders', source_id: (0, typeorm_2.In)(orderIds) },
                ...(links.length ? [{ tenant_id: tenantId, id: (0, typeorm_2.In)(links.map((link) => link.electronic_invoice_id)) }] : []),
            ],
            select: [
                'id',
                'source_id',
                'uuid',
                'rfc_emisor',
                'series',
                'folio',
                'tipo_comprobante',
                'rfc_receptor',
                'receptor_nombre',
                'total',
                'currency',
                'stamp_status',
                'sat_status',
                'stamped_at',
                'updated_at',
                'sat_last_sync_at',
                'created_at',
            ],
        });
        const invoices = (0, grouped_invoice_util_1.spreadGroupedInvoices)(found, links, orderIds);
        const built = (0, sales_order_downloads_util_1.buildOrderDownloads)(orderIds, invoices, []);
        const shortcuts = new Map();
        for (const orderId of orderIds) {
            shortcuts.set(orderId, built.get(orderId)?.invoice ?? null);
        }
        return shortcuts;
    }
    async loadOrderDownloads(tenantId, orderIds) {
        if (!orderIds.length)
            return new Map();
        const links = await (0, grouped_invoice_util_1.loadGroupedInvoiceLinks)(this.dataSource.manager, tenantId, orderIds);
        const found = await this.dataSource.getRepository(electronic_invoice_entity_1.ElectronicInvoice).find({
            where: [
                { tenant_id: tenantId, source_module: 'sales_orders', source_id: (0, typeorm_2.In)(orderIds) },
                ...(links.length ? [{ tenant_id: tenantId, id: (0, typeorm_2.In)(links.map((link) => link.electronic_invoice_id)) }] : []),
            ],
            select: [
                'id',
                'source_id',
                'uuid',
                'rfc_emisor',
                'series',
                'folio',
                'tipo_comprobante',
                'rfc_receptor',
                'receptor_nombre',
                'total',
                'currency',
                'stamp_status',
                'sat_status',
                'stamped_at',
                'updated_at',
                'sat_last_sync_at',
                'created_at',
            ],
        });
        const invoices = (0, grouped_invoice_util_1.spreadGroupedInvoices)(found, links, orderIds);
        const documents = await this.dataSource
            .getRepository(sales_order_document_entity_1.SalesOrderDocument)
            .createQueryBuilder('doc')
            .innerJoin('doc.document_type', 'docType')
            .select('doc.id', 'id')
            .addSelect('doc.sales_order_id', 'sales_order_id')
            .addSelect('doc.file_name', 'file_name')
            .addSelect('doc.file_path', 'file_path')
            .addSelect('doc.created_at', 'created_at')
            .addSelect('docType.name', 'type_name')
            .where('doc.sales_order_id IN (:...orderIds)', { orderIds })
            .getRawMany();
        const built = (0, sales_order_downloads_util_1.buildOrderDownloads)(orderIds, invoices, documents);
        const signed = new Map();
        await Promise.all(orderIds.map(async (orderId) => {
            const downloads = built.get(orderId) ?? (0, sales_order_downloads_util_1.emptyOrderDownloads)();
            const orderDocument = downloads.order_document;
            const orderKind = orderDocument?.kind === 'delivery' ? 'delivery' : 'original';
            let url = null;
            if (orderDocument?.file_path && orderDocument.kind !== 'ticket') {
                try {
                    url = await this.s3Service.getSignedUrl(orderDocument.file_path, 900);
                }
                catch {
                    url = null;
                }
            }
            signed.set(orderId, {
                invoice: downloads.invoice,
                ticket: downloads.ticket
                    ? { id: downloads.ticket.id, file_name: downloads.ticket.file_name }
                    : null,
                order_document: orderDocument && orderDocument.kind !== 'ticket'
                    ? {
                        id: orderDocument.id,
                        file_name: orderDocument.file_name,
                        kind: orderKind,
                        url,
                    }
                    : null,
            });
        }));
        return signed;
    }
    async placeAdvanceDifferenceInCaja(id, tenantId, userId) {
        await this.soRepo.update({ id, tenant_id: tenantId }, {
            pos_stage: sales_order_pos_stage_enum_1.SalesOrderPosStage.Caja,
            general_status: 'Surtida',
            payment_status: 'Pendiente',
            updated_by: userId,
        });
        const order = await this.soRepo.findOne({ where: { id, tenant_id: tenantId } });
        if (order) {
            this.posShiftsService.notifyCajaArrived({
                tenantId,
                branchId: order.billing_branch_id,
                id: order.id,
                kind: 'sale',
                folio: order.folio,
            });
        }
    }
    async linkConvertedFromQuotation(salesOrderId, quotationId, tenantId) {
        await this.soRepo.update({ id: salesOrderId, tenant_id: tenantId }, { converted_from_quotation_id: quotationId });
    }
    async findOne(id, tenantId) {
        const so = await this.soRepo.findOne({
            where: { id, tenant_id: tenantId },
            relations: [
                'customer', 'billing_branch', 'warehouse', 'warehouse.billing_branch', 'fiscal_configuration',
                'seller_user', 'assigned_seller_user', 'terminal_user', 'collected_by_user', 'corroborator',
                'line_items', 'line_items.product', 'line_items.product_uom', 'line_items.product_uom.uom',
                'line_items.product_discount',
                'global_discount',
                'line_items.base_uom',
                'line_items.batch_allocations', 'line_items.batch_allocations.inventory_batch',
            ],
        });
        if (!so)
            throw new common_1.NotFoundException(`Sales order not found: ${id}`);
        return so;
    }
    async findOneDetail(id, tenantId) {
        const so = await this.findOne(id, tenantId);
        const posCollection = await this.posCollectionRepo.findOne({
            where: { sales_order_id: id, tenant_id: tenantId },
            relations: ['customer', 'collected_by_user'],
        });
        if (posCollection && so.customer_id !== posCollection.customer_id) {
            await this.soRepo.update({ id: so.id, tenant_id: tenantId }, { customer_id: posCollection.customer_id });
            so.customer_id = posCollection.customer_id;
            so.customer = posCollection.customer ?? so.customer;
        }
        const customerSummary = (0, pos_sale_collection_mapper_1.mapPosCustomer)(so.customer);
        const appliedLineDiscounts = (0, sales_order_discount_mapper_1.mapAppliedLineDiscountsFromOrder)(so);
        const discountSummary = (0, sales_order_discount_mapper_1.mapOrderDiscountSummary)(so);
        const paymentData = await this.getPaymentsForOrder(so);
        const paymentDisplay = (0, sales_order_payment_display_util_1.buildSalesOrderPaymentDisplay)({
            collection: posCollection,
            payments: paymentData.payments,
            isCredit: !!so.is_credit,
        });
        const collectionChannel = (0, sales_order_collection_channel_util_1.resolveSalesOrderCollectionChannel)({
            hasPosCollection: !!posCollection,
            paymentSources: paymentData.payments.map((payment) => payment.source),
            inferredPosCollection: so.sales_order_type === 'POS' && !!so.collected_by_user_id,
        });
        const cancelBlockedReason = await this.getCancelBlockedReason(so, tenantId);
        const collectionActions = await this.collectionActions(so, tenantId);
        const advance = await this.describeAdvance(so, tenantId);
        const rules = await this.loadRules(tenantId);
        const controlDesk = await this.warehouseControlService.getSalesOrderSummary(so.id, tenantId);
        const header = {
            ...this.mapOrderLocation(so),
            public_invoice_code: so.public_invoice_code ?? null,
            self_invoice_url: so.public_invoice_code
                ? (0, public_invoice_code_util_1.buildSelfInvoicePortalUrl)(so.public_invoice_code, so.customer?.email)
                : null,
            customer_display_name: customerSummary?.display_name ?? (0, pos_sale_collection_mapper_1.formatCustomerDisplayName)(so.customer),
            customer_summary: customerSummary,
            seller_user: (0, pos_sale_collection_mapper_1.mapPosUser)(so.seller_user),
            assigned_seller_user: (0, pos_sale_collection_mapper_1.mapPosUser)(so.assigned_seller_user),
            terminal_user: (0, pos_sale_collection_mapper_1.mapPosUser)(so.terminal_user),
            collected_by_user: (0, pos_sale_collection_mapper_1.mapPosUser)(so.collected_by_user),
            corroborated_by_user: (0, pos_sale_collection_mapper_1.mapPosUser)(so.corroborator),
            pos_collection: posCollection ? (0, pos_sale_collection_mapper_1.mapPosSaleCollection)(posCollection) : null,
            payment_method: paymentDisplay.payment_method,
            payment_method_label: paymentDisplay.payment_method_label,
            payment_breakdown_label: paymentDisplay.payment_breakdown_label,
            payment_display: paymentDisplay,
            collection_channel: collectionChannel.collection_channel,
            collection_channel_label: collectionChannel.collection_channel_label,
            payments: paymentData.payments,
            payments_summary: paymentData.summary,
            applied_line_discounts: appliedLineDiscounts,
            applied_global_discount: discountSummary.global_discount,
            applied_discounts: appliedLineDiscounts,
            discount_summary: discountSummary,
            can_cancel: cancelBlockedReason === null,
            cancel_blocked_reason: cancelBlockedReason,
            can_send_to_collection: collectionActions.canSend,
            can_withdraw_from_collection: collectionActions.canWithdraw,
            collection_send_blocked_reason: collectionActions.sendBlockedReason,
            collection_withdraw_blocked_reason: collectionActions.withdrawBlockedReason,
            advance_invoicing_enabled: advance.enabled,
            advances_pos_only: (0, advances_pos_only_util_1.isAdvancesPosOnly)(so.fiscal_configuration),
            can_stamp_advance: advance.canStamp && !(0, advances_pos_only_util_1.isAdvancesPosOnly)(so.fiscal_configuration),
            can_apply_advance: advance.canApply && !(0, advances_pos_only_util_1.isAdvancesPosOnly)(so.fiscal_configuration),
            advance_invoice: advance.summary,
            can_edit_lines: this.resolveCanEditLines(so.general_status, controlDesk, rules.full_edit) &&
                !advance.summary &&
                !(await this.dataSource.manager.count(sales_order_redelivery_entity_1.SalesOrderRedelivery, { where: { sales_order_id: so.id } })),
            full_edit: rules.full_edit,
            control_desk: controlDesk,
        };
        return {
            header,
            sales_order: {
                ...so,
                line_items: (so.line_items ?? []).map(sales_order_discount_mapper_1.mapLineItemWithDiscount),
            },
            pos_collection: header.pos_collection,
            payment_display: paymentDisplay,
            payments: paymentData.payments,
            payments_summary: paymentData.summary,
            applied_line_discounts: appliedLineDiscounts,
            applied_global_discount: discountSummary.global_discount,
            applied_discounts: appliedLineDiscounts,
            discount_summary: discountSummary,
        };
    }
    async getPayments(id, tenantId) {
        const order = await this.findOne(id, tenantId);
        return this.getPaymentsForOrder(order);
    }
    async createPayment(salesOrderId, dto, tenantId, userId, source = 'manual') {
        const order = await this.findOne(salesOrderId, tenantId);
        if (order.general_status === 'Cancelada') {
            throw new common_1.BadRequestException('No se pueden registrar pagos en una orden cancelada');
        }
        if (order.payment_status === 'Pagado') {
            throw new common_1.BadRequestException('La orden ya está pagada');
        }
        if (dto.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CREDIT) {
            throw new common_1.BadRequestException('El crédito solo se registra desde cobranza POS');
        }
        if (dto.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER &&
            !dto.reference_number?.trim()) {
            throw new common_1.BadRequestException('reference_number es obligatorio para transferencia');
        }
        if (dto.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CHECK &&
            !dto.reference_number?.trim()) {
            throw new common_1.BadRequestException('reference_number es obligatorio para cheque');
        }
        const existing = await this.paymentRepo.find({
            where: { sales_order_id: salesOrderId, tenant_id: tenantId },
        });
        const creditNotesTotal = await this.vigenteCreditNotesTotal(order);
        const currentSummary = this.buildPaymentSummary(order, existing, creditNotesTotal);
        const received = source === 'manual' && (await this.usesPaymentDayRate(tenantId))
            ? await this.convertReceived(order, dto, currentSummary.amount_pending)
            : null;
        if (!received && dto.amount > currentSummary.amount_pending + 0.001) {
            throw new common_1.BadRequestException(`El monto excede el saldo pendiente (${currentSummary.amount_pending.toFixed(2)} ${currentSummary.currency})`);
        }
        const payment = this.paymentRepo.create({
            id: (0, uuid_1.v4)(),
            tenant_id: tenantId,
            sales_order_id: salesOrderId,
            payment_date: new Date(dto.payment_date),
            amount: dto.amount,
            currency: dto.currency ?? 'MXN',
            ...received,
            payment_method: dto.payment_method,
            reference_number: dto.reference_number?.trim() || null,
            notes: dto.notes?.trim() || null,
            source,
            created_by: userId,
        });
        await this.paymentRepo.save(payment);
        await this.captureDebtQuietly(this.debtLedger.capturePayment({
            tenantId,
            salesOrderId,
            paymentId: payment.id,
            userId,
            source,
        }), `abono ${payment.id}`);
        const updatedPayments = [...existing, payment];
        const summary = this.buildPaymentSummary(order, updatedPayments, creditNotesTotal);
        order.payment_status = summary.payment_status;
        order.updated_by = userId;
        if (summary.payment_status === 'Pagado' && source === 'manual') {
            order.collected_by_user_id = userId;
        }
        await this.soRepo.save(order);
        const mapped = await this.mapPaymentWithDocuments(payment);
        return { payment: mapped, summary };
    }
    usesPaymentDayRate(tenantId) {
        return (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.dataSource.query(sql, params), tenantId, tenant_submodule_util_1.POS_CREDIT_PAYMENTS_SUBMODULE);
    }
    async paymentRates(order, date) {
        const [daily, invoices] = await Promise.all([
            this.exchangeRateService.getDailyRate(order.tenant_id, date),
            this.electronicInvoiceService.findBySource(order.tenant_id, 'sales_orders', order.id),
        ]);
        const today = Number(daily?.exchange_rate) || null;
        const rated = invoices.map((invoice) => ({
            tipo_comprobante: invoice.tipo_comprobante,
            invoice_role: invoice.invoice_role,
            stamp_status: invoice.stamp_status,
            sat_status: invoice.sat_status,
            currency: invoice.currency,
            rate_attribute: /TipoCambio="[0-9.]+"/.exec(invoice.xml_stamped ?? '')?.[0] ?? null,
        }));
        return {
            today,
            debtRate: (0, credit_payment_util_1.usdDebtRate)(rated, order),
            usdDebt: (0, credit_payment_util_1.usdDebtRates)(rated, order, today),
            rate: (0, credit_payment_util_1.orderPaymentRate)(order, today),
        };
    }
    async getPaymentQuote(id, tenantId, date) {
        const order = await this.findOne(id, tenantId);
        if (!(await this.usesPaymentDayRate(tenantId)))
            return { enabled: false };
        const [rates, payments, notes] = await Promise.all([
            this.paymentRates(order, date),
            this.paymentRepo.find({ where: { sales_order_id: id, tenant_id: tenantId } }),
            this.vigenteCreditNotesTotal(order),
        ]);
        const pending = this.buildPaymentSummary(order, payments, notes).amount_pending;
        const rate = rates.usdDebt?.invoice ?? rates.rate;
        return {
            enabled: true,
            usd_debt: rates.debtRate != null,
            debt_rate: rates.debtRate,
            exchange_rate: rates.today,
            pending_mxn: rates.usdDebt ? (0, credit_payment_util_1.pendingToday)(pending, rates.usdDebt) : pending,
            pending_usd: rates.today && rate ? (0, credit_payment_util_1.pendingInUsd)(pending, rate) : null,
        };
    }
    async convertReceived(order, dto, pending) {
        const currency = dto.currency ?? 'MXN';
        const { today, debtRate, usdDebt, rate } = await this.paymentRates(order, dto.payment_date);
        const converts = currency === 'USD' || debtRate != null;
        if (converts && !today) {
            throw new common_1.BadRequestException('No hay tipo de cambio para la fecha del pago.');
        }
        const amount = (0, credit_payment_util_1.appliedToBalance)(dto.amount, currency, pending, usdDebt, rate);
        if (amount == null || amount <= 0) {
            const due = currency === 'USD' && rate
                ? `USD ${(0, credit_payment_util_1.pendingInUsd)(pending, usdDebt?.invoice ?? rate).toFixed(2)}`
                : `$${(usdDebt ? (0, credit_payment_util_1.pendingToday)(pending, usdDebt) : pending).toFixed(2)}`;
            throw new common_1.BadRequestException(`El monto excede el saldo pendiente (${due})`);
        }
        return {
            amount,
            currency: 'MXN',
            received_currency: currency,
            received_amount: dto.amount,
            exchange_rate: converts ? today : null,
        };
    }
    async createPosTenderPayments(salesOrderId, lines, paymentDate, tenantId, userId) {
        if (lines.length < 2) {
            throw new common_1.BadRequestException('El cobro mixto necesita al menos dos pagos');
        }
        const order = await this.findOne(salesOrderId, tenantId);
        if (order.general_status === 'Cancelada') {
            throw new common_1.BadRequestException('No se pueden registrar pagos en una orden cancelada');
        }
        if (order.payment_status === 'Pagado') {
            throw new common_1.BadRequestException('La orden ya está pagada');
        }
        for (const line of lines) {
            if (line.method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.MIXED ||
                line.method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CREDIT) {
                throw new common_1.BadRequestException('Cada pago del cobro debe ser efectivo, tarjeta, transferencia o cheque');
            }
            if (line.method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER && !line.reference?.trim()) {
                throw new common_1.BadRequestException('reference_number es obligatorio para transferencia');
            }
            if (line.method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CHECK && !line.reference?.trim()) {
                throw new common_1.BadRequestException('reference_number es obligatorio para cheque');
            }
        }
        const existing = await this.paymentRepo.find({
            where: { sales_order_id: salesOrderId, tenant_id: tenantId },
        });
        const creditNotesTotal = await this.vigenteCreditNotesTotal(order);
        const currentSummary = this.buildPaymentSummary(order, existing, creditNotesTotal);
        const incoming = Number(lines.reduce((sum, line) => sum + Number(line.amount || 0), 0).toFixed(2));
        if (incoming > currentSummary.amount_pending + 0.001) {
            throw new common_1.BadRequestException(`El monto excede el saldo pendiente (${currentSummary.amount_pending.toFixed(2)} ${currentSummary.currency})`);
        }
        const capturedAt = new Date();
        const created = lines.map((line, index) => this.paymentRepo.create({
            id: (0, uuid_1.v4)(),
            tenant_id: tenantId,
            sales_order_id: salesOrderId,
            payment_date: new Date(paymentDate),
            amount: line.amount,
            currency: 'MXN',
            payment_method: line.method,
            reference_number: line.reference?.trim() || null,
            notes: line.notes?.trim() || null,
            source: 'pos_cobranza',
            created_by: userId,
            created_at: new Date(capturedAt.getTime() + index * 1000),
        }));
        await this.paymentRepo.save(created);
        for (const payment of created) {
            await this.paymentRepo.query(`UPDATE inv_s_sales_order_payments SET created_at = ? WHERE id = ?`, [payment.created_at, payment.id]);
            await this.captureDebtQuietly(this.debtLedger.capturePayment({
                tenantId,
                salesOrderId,
                paymentId: payment.id,
                userId,
                source: 'pos_cobranza',
            }), `abono ${payment.id}`);
        }
        const summary = this.buildPaymentSummary(order, [...existing, ...created], creditNotesTotal);
        order.payment_status = summary.payment_status;
        order.updated_by = userId;
        await this.soRepo.save(order);
        return summary;
    }
    async deletePayment(salesOrderId, paymentId, tenantId, userId) {
        const order = await this.findOne(salesOrderId, tenantId);
        const payment = await this.paymentRepo.findOne({
            where: { id: paymentId, sales_order_id: salesOrderId, tenant_id: tenantId },
            relations: ['documents'],
        });
        if (!payment) {
            throw new common_1.NotFoundException(`Pago no encontrado: ${paymentId}`);
        }
        if (payment.source === 'pos_cobranza' || payment.source === 'advance') {
            throw new common_1.BadRequestException(payment.source === 'advance'
                ? 'El anticipo se reversa cancelando la factura, mientras el corte siga abierto'
                : 'No se puede eliminar un pago registrado desde cobranza POS');
        }
        const complement = await (0, live_complement_util_1.liveComplementFolio)(this.dataSource.manager, tenantId, {
            payment_id: payment.id,
            sales_order_id: salesOrderId,
        });
        if (complement) {
            throw new common_1.BadRequestException(`Este pago tiene el complemento ${complement}. Cancela primero el complemento.`);
        }
        for (const doc of payment.documents ?? []) {
            try {
                await this.s3Service.deleteFile(doc.s3_key);
            }
            catch {
            }
        }
        await this.captureDebtQuietly(this.debtLedger.capturePaymentReversal({
            tenantId,
            paymentId,
            userId,
        }), `reversa ${paymentId}`);
        await this.paymentRepo.remove(payment);
        const paymentData = await this.getPaymentsForOrder(order);
        order.payment_status = paymentData.summary.payment_status;
        order.updated_by = userId;
        if (paymentData.summary.payment_status === 'Pendiente') {
            order.collected_by_user_id = null;
        }
        await this.soRepo.save(order);
        return { success: true, id: paymentId, summary: paymentData.summary };
    }
    async uploadPaymentDocument(salesOrderId, paymentId, tenantId, userId, file, notes) {
        await this.findOne(salesOrderId, tenantId);
        const payment = await this.paymentRepo.findOne({
            where: { id: paymentId, sales_order_id: salesOrderId, tenant_id: tenantId },
        });
        if (!payment) {
            throw new common_1.NotFoundException(`Pago no encontrado: ${paymentId}`);
        }
        const s3Key = await this.s3Service.uploadEntityFile(tenantId, 'sales-order-payments', paymentId, 'comprobantes', file.buffer, file.originalname, file.mimetype);
        const document = this.paymentDocumentRepo.create({
            id: (0, uuid_1.v4)(),
            tenant_id: tenantId,
            payment_id: paymentId,
            file_name: file.originalname,
            s3_key: s3Key,
            mime_type: file.mimetype,
            file_size: file.size,
            notes: notes?.trim() || null,
            uploaded_by: userId,
        });
        await this.paymentDocumentRepo.save(document);
        return this.mapPaymentDocument(document);
    }
    async getPaymentDocuments(salesOrderId, paymentId, tenantId) {
        await this.findOne(salesOrderId, tenantId);
        const payment = await this.paymentRepo.findOne({
            where: { id: paymentId, sales_order_id: salesOrderId, tenant_id: tenantId },
        });
        if (!payment) {
            throw new common_1.NotFoundException(`Pago no encontrado: ${paymentId}`);
        }
        const docs = await this.paymentDocumentRepo.find({
            where: { payment_id: paymentId, tenant_id: tenantId },
            order: { created_at: 'DESC' },
        });
        return Promise.all(docs.map((doc) => this.mapPaymentDocument(doc)));
    }
    async deletePaymentDocument(salesOrderId, paymentId, documentId, tenantId) {
        await this.findOne(salesOrderId, tenantId);
        const doc = await this.paymentDocumentRepo.findOne({
            where: {
                id: documentId,
                payment_id: paymentId,
                tenant_id: tenantId,
            },
            relations: ['payment'],
        });
        if (!doc || doc.payment?.sales_order_id !== salesOrderId) {
            throw new common_1.NotFoundException('Documento de pago no encontrado');
        }
        try {
            await this.s3Service.deleteFile(doc.s3_key);
        }
        catch {
        }
        await this.paymentDocumentRepo.remove(doc);
        return { success: true, id: documentId };
    }
    async getAmountPending(salesOrderId, tenantId) {
        const order = await this.soRepo.findOne({
            where: { id: salesOrderId, tenant_id: tenantId },
            select: ['id', 'total'],
        });
        if (!order) {
            throw new common_1.NotFoundException(`Sales order not found: ${salesOrderId}`);
        }
        const pendingByOrder = await this.getAmountPendingMap([order], tenantId);
        return pendingByOrder.get(order.id) ?? Number(order.total || 0);
    }
    async getAmountPendingMap(orders, tenantId) {
        const pendingByOrder = new Map();
        if (orders.length === 0) {
            return pendingByOrder;
        }
        const paidRows = await this.paymentRepo
            .createQueryBuilder('p')
            .select('p.sales_order_id', 'sales_order_id')
            .addSelect('COALESCE(SUM(p.amount), 0)', 'paid')
            .where('p.tenant_id = :tenantId', { tenantId })
            .andWhere('p.sales_order_id IN (:...ids)', {
            ids: orders.map((order) => order.id),
        })
            .groupBy('p.sales_order_id')
            .getRawMany();
        const paidByOrder = new Map(paidRows.map((row) => [row.sales_order_id, Number(row.paid)]));
        for (const order of orders) {
            const total = Number(order.total || 0);
            const paid = paidByOrder.get(order.id) ?? 0;
            pendingByOrder.set(order.id, Math.max(Number((total - paid).toFixed(2)), 0));
        }
        return pendingByOrder;
    }
    async getPaymentDisplayByOrderIds(tenantId, orders) {
        const displayByOrder = new Map();
        if (orders.length === 0)
            return displayByOrder;
        const orderIds = orders.map((order) => order.id);
        const collections = await this.posCollectionRepo.find({
            where: { tenant_id: tenantId, sales_order_id: (0, typeorm_2.In)(orderIds) },
        });
        const payments = await this.paymentRepo.find({
            where: { tenant_id: tenantId, sales_order_id: (0, typeorm_2.In)(orderIds) },
            select: ['id', 'sales_order_id', 'payment_method', 'amount', 'currency', 'source'],
        });
        const collectionByOrder = new Map(collections.map((row) => [row.sales_order_id, row]));
        const paymentsByOrder = new Map();
        for (const payment of payments) {
            const list = paymentsByOrder.get(payment.sales_order_id) ?? [];
            list.push(payment);
            paymentsByOrder.set(payment.sales_order_id, list);
        }
        const channelByOrder = (0, sales_order_collection_channel_util_1.mapCollectionChannelByOrderId)(orders, collections, payments);
        for (const order of orders) {
            const channel = channelByOrder.get(order.id) ?? {
                collection_channel: null,
                collection_channel_label: null,
            };
            displayByOrder.set(order.id, {
                display: (0, sales_order_payment_display_util_1.buildSalesOrderPaymentDisplay)({
                    collection: collectionByOrder.get(order.id),
                    payments: paymentsByOrder.get(order.id),
                    isCredit: !!order.is_credit,
                }),
                collection_channel: channel.collection_channel,
                collection_channel_label: channel.collection_channel_label,
            });
        }
        return displayByOrder;
    }
    async getPaymentsForOrder(order) {
        const payments = await this.paymentRepo.find({
            where: { sales_order_id: order.id, tenant_id: order.tenant_id },
            relations: ['documents', 'creator'],
            order: { payment_date: 'ASC', created_at: 'ASC' },
        });
        const mapped = await Promise.all(payments.map((p) => this.mapPaymentWithDocuments(p)));
        const creditNotesTotal = await this.vigenteCreditNotesTotal(order);
        return {
            payments: mapped,
            summary: this.buildPaymentSummary(order, payments, creditNotesTotal),
        };
    }
    async assertPosSellerUser(userId, tenantId, notFoundMessage) {
        const user = await this.userRepo.findOne({
            where: { id: userId, tenant_id: tenantId },
        });
        if (!user) {
            throw new common_1.BadRequestException(notFoundMessage);
        }
        if (user.pos_user_code == null) {
            throw new common_1.BadRequestException('El vendedor debe tener un código POS');
        }
        return user;
    }
    async resolveAssignedSellerUserId(tenantId, customerId, sellerUserId, explicitAssignedSellerId, options) {
        if (explicitAssignedSellerId) {
            if (options?.allowWithoutPosCode) {
                const explicit = await this.userRepo.findOne({
                    where: { id: explicitAssignedSellerId, tenant_id: tenantId },
                    select: ['id'],
                });
                if (!explicit) {
                    throw new common_1.BadRequestException('Comisionado no válido');
                }
                return explicit.id;
            }
            const explicit = await this.assertPosSellerUser(explicitAssignedSellerId, tenantId, 'Comisionado no válido');
            return explicit.id;
        }
        const customer = await this.customerRepo.findOne({
            where: { id: customerId, tenant_id: tenantId },
            select: ['id', 'assigned_seller_user_id'],
        });
        if (customer?.assigned_seller_user_id) {
            const assigned = await this.userRepo.findOne({
                where: { id: customer.assigned_seller_user_id, tenant_id: tenantId },
                select: ['id', 'pos_user_code'],
            });
            if (assigned?.pos_user_code != null) {
                return assigned.id;
            }
        }
        return sellerUserId;
    }
    mapOrderLocation(so) {
        const branch = so.billing_branch ?? so.warehouse?.billing_branch ?? null;
        const fiscal = so.fiscal_configuration ?? null;
        const { warehouse: _warehouse, ...rest } = so;
        return {
            ...rest,
            razon_social: fiscal?.razon_social ?? so.fiscal_razon_social ?? null,
            sucursal: branch?.code ?? null,
            fiscal_configuration: fiscal
                ? {
                    id: fiscal.id,
                    razon_social: fiscal.razon_social,
                    rfc: fiscal.rfc,
                }
                : null,
            billing_branch_id: so.billing_branch_id ?? so.warehouse?.billing_branch_id ?? branch?.id ?? null,
            billing_branch: branch
                ? {
                    id: branch.id,
                    code: branch.code,
                    address: branch.address,
                    city: branch.city,
                    state: branch.state,
                    country: branch.country,
                    postal_code: branch.postal_code,
                }
                : null,
        };
    }
    async vigenteCreditNotesTotal(order) {
        const invoices = await this.electronicInvoiceService.findBySource(order.tenant_id, 'sales_orders', order.id);
        return (0, credit_note_util_1.sumVigenteCommercialCreditNotes)(invoices);
    }
    buildPaymentSummary(order, payments, creditNotesTotal = 0) {
        const orderTotal = Number(order.total || 0);
        const amountPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
        const cashPending = Math.max(Number((orderTotal - amountPaid).toFixed(2)), 0);
        const effect = (0, credit_note_util_1.splitCreditNoteEffect)({
            orderTotal,
            amountPaid,
            creditNotesTotal,
        });
        const currency = order.currency === 'USD' ? 'USD' : 'MXN';
        return {
            amount_paid: Number(amountPaid.toFixed(2)),
            amount_pending: effect.pendingAfter,
            payment_status: cashPending <= 0 ? 'Pagado' : 'Pendiente',
            currency,
            order_total: Number(orderTotal.toFixed(2)),
            credit_notes_total: Number(Number(creditNotesTotal || 0).toFixed(2)),
            customer_credit: effect.customerCredit,
        };
    }
    async mapPaymentWithDocuments(payment) {
        const documents = await Promise.all((payment.documents ?? []).map((doc) => this.mapPaymentDocument(doc)));
        return {
            id: payment.id,
            sales_order_id: payment.sales_order_id,
            payment_date: payment.payment_date,
            amount: Number(payment.amount),
            currency: payment.currency,
            received_currency: payment.received_currency ?? null,
            received_amount: payment.received_amount == null ? null : Number(payment.received_amount),
            exchange_rate: payment.exchange_rate == null ? null : Number(payment.exchange_rate),
            payment_method: payment.payment_method,
            reference_number: payment.reference_number,
            notes: payment.notes,
            source: payment.source,
            source_label: (0, sales_order_collection_channel_util_1.collectionChannelSourceLabel)(payment.source),
            created_by: payment.created_by,
            created_by_name: payment.creator
                ? [payment.creator.first_name, payment.creator.last_name].filter(Boolean).join(' ').trim()
                : null,
            created_at: payment.created_at,
            documents,
        };
    }
    async mapPaymentDocument(doc) {
        let url = null;
        try {
            url = await this.s3Service.getSignedUrl(doc.s3_key, 900);
        }
        catch {
            url = null;
        }
        return {
            id: doc.id,
            payment_id: doc.payment_id,
            file_name: doc.file_name,
            mime_type: doc.mime_type,
            file_size: Number(doc.file_size),
            notes: doc.notes,
            uploaded_by: doc.uploaded_by,
            created_at: doc.created_at,
            url,
        };
    }
    async updateNotes(id, dto, tenantId, userId) {
        const so = await this.findOne(id, tenantId);
        if (so.general_status === 'Cancelada') {
            throw new common_1.BadRequestException('No se pueden editar notas de una orden cancelada');
        }
        so.notes = dto.notes?.trim() ? dto.notes.trim() : null;
        so.updated_by = userId;
        await this.soRepo.save(so);
        this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId).catch((err) => {
            this.logger.error('[PDF] Error regenerando PDF tras actualizar observaciones:', err);
        });
        this.posReceiptService.refreshTicketIfExists(tenantId, id, userId).catch((err) => {
            this.logger.warn(`No se pudo refrescar el ticket tras actualizar observaciones: ${err}`);
        });
        return this.findOne(id, tenantId);
    }
    async updateForShipping(id, forShipping, tenantId, userId) {
        const so = await this.findOne(id, tenantId);
        if (so.general_status === 'Cancelada') {
            throw new common_1.BadRequestException('No se puede cambiar el envío de una orden cancelada');
        }
        so.for_shipping = !!forShipping;
        so.updated_by = userId;
        await this.soRepo.save(so);
        return this.findOne(id, tenantId);
    }
    async updateSeller(id, sellerUserId, tenantId, userId) {
        const so = await this.soRepo.findOne({
            where: { id, tenant_id: tenantId },
            select: ['id', 'general_status'],
        });
        if (!so) {
            throw new common_1.NotFoundException(`Sales order not found: ${id}`);
        }
        if (so.general_status === 'Cancelada') {
            throw new common_1.BadRequestException('No se puede cambiar el vendedor de una orden cancelada');
        }
        const seller = await this.assertPosSellerUser(sellerUserId, tenantId, 'Vendedor no válido');
        await this.soRepo.update({ id, tenant_id: tenantId }, { seller_user_id: seller.id, updated_by: userId });
    }
    async updateAssignedSeller(id, assignedSellerUserId, tenantId, userId) {
        const so = await this.soRepo.findOne({
            where: { id, tenant_id: tenantId },
            select: ['id', 'general_status'],
        });
        if (!so) {
            throw new common_1.NotFoundException(`Sales order not found: ${id}`);
        }
        if (so.general_status === 'Cancelada') {
            throw new common_1.BadRequestException('No se puede cambiar el comisionado de una orden cancelada');
        }
        const assigned = await this.assertPosSellerUser(assignedSellerUserId, tenantId, 'Comisionado no válido');
        await this.soRepo.update({ id, tenant_id: tenantId }, { assigned_seller_user_id: assigned.id, updated_by: userId });
    }
    async fulfill(id, dto, tenantId, userId) {
        const so = await this.findOne(id, tenantId);
        if (so.general_status === 'En Selección' || so.general_status === 'Reservada') {
            throw new common_1.BadRequestException(`La orden ${so.folio} está en selección; debe corroborarse en Mesa de Control`);
        }
        if (await (0, current_delivery_util_1.openRedelivery)(this.dataSource.manager, id)) {
            throw new common_1.BadRequestException(`Lo que falta de ${so.folio} se surte en Mesa de Control.`);
        }
        if (so.general_status !== 'Creada') {
            throw new common_1.BadRequestException(`La orden ${so.folio} ya fue ${so.general_status.toLowerCase()}`);
        }
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const existingAllocations = (so.line_items ?? []).flatMap((line) => line.batch_allocations ?? []);
            if (existingAllocations.length) {
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id }, {
                    general_status: 'Surtida',
                    ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
                    updated_by: userId,
                });
            }
            else {
                await this.fulfillOrderLines(qr, id, this.allocationScope(so), so.line_items, userId, dto.notes ?? so.notes ?? undefined);
            }
            await qr.commitTransaction();
            this.logger.log(`Sales order ${so.folio} fulfilled by user ${userId}`);
            return this.findOne(id, tenantId);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async cancel(id, tenantId, userId) {
        const so = await this.findOne(id, tenantId);
        const blockedReason = await this.getCancelBlockedReason(so, tenantId);
        if (blockedReason) {
            throw new common_1.BadRequestException(blockedReason);
        }
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const allAllocations = (so.line_items ?? []).flatMap((d) => d.batch_allocations ?? []);
            if (allAllocations.length) {
                await this.fulfillmentService.releaseAllocations(allAllocations, qr.manager);
                this.logger.log(`Sales order ${so.folio}: released ${allAllocations.length} batch allocation(s) on cancel`);
            }
            await this.controlDeskLifecycle.cancelJobForSalesOrder(qr.manager, tenantId, id, userId);
            await (0, order_trip_util_1.removeFromOpenTrips)(qr.manager, tenantId, id, so.folio);
            await qr.manager.update(sales_order_entity_1.SalesOrder, { id }, {
                general_status: 'Cancelada',
                updated_by: userId,
            });
            await qr.manager.update(sales_order_redelivery_entity_1.SalesOrderRedelivery, { sales_order_id: id, status: 'open' }, { status: 'cancelled', closed_at: new Date() });
            if (so.converted_from_quotation_id) {
                await qr.manager.update(quotation_entity_1.Quotation, {
                    id: so.converted_from_quotation_id,
                    tenant_id: tenantId,
                    converted_to_sales_order_id: id,
                    general_status: 'Convertida',
                }, {
                    general_status: 'Creada',
                    converted_to_sales_order_id: null,
                    updated_by: userId,
                });
            }
            await qr.commitTransaction();
            this.logger.log(`Sales order ${so.folio} cancelled by user ${userId}`);
            await this.captureDebtQuietly(this.debtLedger.captureChargeReversal({
                tenantId,
                salesOrderId: id,
                userId,
            }), `cancelación ${so.folio}`);
            return this.findOne(id, tenantId);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async captureCreditCharge(salesOrderId, tenantId, userId) {
        await this.captureDebtQuietly(this.debtLedger.captureCharge({
            tenantId,
            salesOrderId,
            userId,
        }), `crédito ${salesOrderId}`);
    }
    async capturePosPayments(tenantId, userId, payments) {
        for (const payment of payments) {
            await this.captureDebtQuietly(this.debtLedger.capturePayment({
                tenantId,
                salesOrderId: payment.sales_order_id,
                paymentId: payment.id,
                userId,
                source: 'pos_cobranza',
            }), `abono ${payment.id}`);
        }
    }
    async captureWeighedCharge(salesOrderId, tenantId, userId) {
        await this.captureDebtQuietly(this.debtLedger.captureCharge({ tenantId, salesOrderId, userId }), `cargo al pesar ${salesOrderId}`);
    }
    async captureDebtQuietly(action, context) {
        try {
            await action;
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this.logger.error(`Flujo de deuda no capturado (${context}): ${message}`);
        }
    }
    async getCancelBlockedReason(so, tenantId) {
        if (so.general_status === 'Cancelada') {
            return 'La orden ya está cancelada';
        }
        const tripBlock = await (0, order_trip_util_1.openTripBlock)(this.dataSource.manager, tenantId, so.id, so.folio);
        if (tripBlock)
            return tripBlock;
        const delivered = (so.line_items ?? []).some((line) => (line.batch_allocations ?? []).some((row) => !!row.delivered_at));
        if (delivered) {
            return 'El cliente ya recibió parte de la orden. Si ya no quiere lo que falta, cancela la entrega pendiente.';
        }
        if (so.converted_from_quotation_id) {
            if (so.payment_status === 'Pagado') {
                return 'La orden ya fue cobrada. No se puede cancelar ni regresar la cotización.';
            }
            const collection = await this.posCollectionRepo.findOne({
                where: { sales_order_id: so.id, tenant_id: tenantId },
            });
            if (collection) {
                return 'La orden ya fue cobrada en caja. No se puede cancelar ni regresar la cotización.';
            }
            const payments = await this.paymentRepo.count({ where: { sales_order_id: so.id } });
            if (payments > 0) {
                return 'La orden tiene pagos. Elimínalos antes de cancelar para regresar la cotización.';
            }
        }
        const vigentes = await this.electronicInvoiceService.findVigenteBySource(tenantId, 'sales_orders', so.id);
        const blockers = vigentes.filter((invoice) => {
            const tipo = (invoice.tipo_comprobante || 'I').toUpperCase();
            if (tipo !== 'I')
                return false;
            if (!(0, credit_note_util_1.isCreditableIncomeInvoice)(invoice))
                return true;
            return !(0, credit_note_util_1.isIncomeCoveredByCreditNotes)(invoice, vigentes);
        });
        if (!blockers.length) {
            return null;
        }
        const first = blockers[0];
        const uuidLabel = first.uuid ? ` (UUID ${first.uuid})` : '';
        return `No se puede cancelar la orden: tiene una factura CFDI vigente${uuidLabel}. Cancela la factura primero o cubre el total con una nota de crédito.`;
    }
    async getPosReturnBlockedReason(order, tenantId) {
        if (order.sales_order_type !== 'POS') {
            return 'Solo se pueden reintegrar órdenes POS';
        }
        if (order.general_status === 'Cancelada') {
            return 'La orden está cancelada';
        }
        if (order.payment_status !== 'Pendiente') {
            return 'La orden ya fue cobrada';
        }
        if (order.pos_stage === sales_order_pos_stage_enum_1.SalesOrderPosStage.Ventas) {
            return 'La orden ya está en ventas';
        }
        if (order.general_status !== 'Surtida' && order.general_status !== 'En cola') {
            return 'La orden no está pendiente de cobro';
        }
        const collection = await this.posCollectionRepo.findOne({
            where: { sales_order_id: order.id, tenant_id: tenantId },
        });
        if (collection) {
            return 'La orden ya fue cobrada en caja';
        }
        const amountPending = await this.getAmountPending(order.id, tenantId);
        if (amountPending + 0.001 < Number(order.total)) {
            return 'La orden tiene pagos registrados. No se puede regresar a ventas';
        }
        const vigentes = await this.electronicInvoiceService.findVigenteBySource(tenantId, 'sales_orders', order.id);
        if (vigentes.length) {
            return 'La orden tiene una factura vigente. No se puede regresar a ventas';
        }
        return null;
    }
    async replace(id, dto, tenantId, userId) {
        const existing = await this.findOne(id, tenantId);
        if (existing.general_status !== 'Creada' &&
            existing.general_status !== 'En Selección') {
            throw new common_1.BadRequestException(`Cannot edit sales order with status: ${existing.general_status}`);
        }
        await this.assertNoRedeliveries(this.dataSource.manager, id);
        const isPosSale = (dto.sales_order_type || existing.sales_order_type) === 'POS';
        await this.assertLineQuantities(tenantId, dto.line_items, isPosSale);
        await this.applyCreationDefaults(tenantId, dto, isPosSale);
        const location = await this.resolveSalesOrderLocation(tenantId, dto, isPosSale, userId);
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const existingJob = await this.controlDeskLifecycle.findActiveJob(qr.manager, tenantId, id);
            this.controlDeskLifecycle.assertJobEditable(existingJob);
            const existingAllocations = await qr.manager
                .createQueryBuilder(sales_order_batch_allocation_entity_1.SalesOrderBatchAllocation, 'alloc')
                .innerJoin('alloc.sales_order_detail', 'detail')
                .where('detail.sales_order_id = :id', { id })
                .getMany();
            if (existingAllocations.length) {
                await this.fulfillmentService.releaseAllocations(existingAllocations, qr.manager);
            }
            (0, sales_order_clone_util_1.carryOverCustomDescriptions)(existing.line_items ?? [], dto.line_items);
            await qr.manager.delete(sales_order_detail_entity_1.SalesOrderDetail, { sales_order_id: id });
            const so = await qr.manager.findOne(sales_order_entity_1.SalesOrder, { where: { id, tenant_id: tenantId } });
            if (!so) {
                throw new common_1.NotFoundException(`Sales order not found: ${id}`);
            }
            if (so.fiscal_configuration_id !== dto.fiscal_configuration_id && (await (0, company_folio_util_1.foliosPerCompany)(qr.manager, tenantId))) {
                so.folio = await this.folioService.generateFolio(tenantId, dto.fiscal_configuration_id);
            }
            so.fiscal_configuration_id = dto.fiscal_configuration_id;
            so.billing_branch_id = location.billingBranchId;
            so.warehouse_id = location.warehouseId;
            if (dto.customer_id != null) {
                so.customer_id = dto.customer_id;
            }
            so.expected_delivery_date = new Date(dto.expected_delivery_date || (0, sales_order_creation_settings_util_1.resolveDeliveryDateDefault)('today'));
            if (dto.expected_delivery_date)
                so.delivery_date_pending = false;
            if (dto.expected_delivery_time !== undefined) {
                so.expected_delivery_time = dto.expected_delivery_time || null;
            }
            so.sales_order_type = dto.sales_order_type || so.sales_order_type || 'MANUAL';
            if (dto.fiscal_razon_social !== undefined) {
                so.fiscal_razon_social = dto.fiscal_razon_social;
            }
            so.payment_status = dto.payment_status || so.payment_status;
            if (dto.notes !== undefined) {
                so.notes = dto.notes;
            }
            if (dto.delivery_document !== undefined)
                so.delivery_document = dto.delivery_document;
            if (dto.delivery_payment !== undefined)
                so.delivery_payment = dto.delivery_payment;
            const saleScope = (0, sale_scope_util_1.resolveSaleScope)(dto.sale_scope ?? so.sale_scope, so.sales_order_type === 'POS', (0, sale_scope_util_1.hasFreightLines)(dto.line_items));
            so.sale_scope = saleScope;
            const lineKinds = await this.loadProductKinds(qr, dto.line_items.map((item) => item.product_id));
            this.assertLineItemsMatchSaleScope(dto.line_items, saleScope, lineKinds);
            const hasGoodsLines = [...lineKinds.values()].some((kind) => kind === product_item_kind_enum_1.ProductItemKind.Goods);
            if (dto.for_shipping !== undefined) {
                so.for_shipping = !!dto.for_shipping;
            }
            if (dto.requires_selection_assembly !== undefined && so.sales_order_type === 'MANUAL') {
                so.requires_selection_assembly =
                    saleScope !== sales_order_sale_scope_enum_1.SalesOrderSaleScope.Services &&
                        hasGoodsLines &&
                        !!dto.requires_selection_assembly;
                so.general_status = so.requires_selection_assembly
                    ? 'En Selección'
                    : 'Creada';
            }
            else if (saleScope === sales_order_sale_scope_enum_1.SalesOrderSaleScope.Services || !hasGoodsLines) {
                so.requires_selection_assembly = false;
                if (so.general_status === 'En Selección') {
                    so.general_status = 'Creada';
                }
            }
            so.updated_by = userId;
            await qr.manager.save(sales_order_entity_1.SalesOrder, so);
            const savedDetails = await this.insertSalesOrderLineItems(qr, so.id, dto.line_items, userId, tenantId, so.fiscal_configuration_id);
            await this.recomputeTotals(qr, so.id, tenantId, userId);
            await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
                tenantId,
                userId,
                salesOrder: so,
                details: savedDetails,
                requiresSelection: !!so.requires_selection_assembly,
            });
            await this.holdManualInventoryIfNeeded(qr, so, savedDetails, userId);
            await qr.commitTransaction();
            this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId).catch((err) => {
                this.logger.error('[PDF] Error regenerating DOCUMENTO_ORIGINAL after sales order replace:', err);
            });
            return this.findOne(id, tenantId);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async cloneOrder(id, dto, tenantId, userId) {
        const source = await this.findOne(id, tenantId);
        if (source.sales_order_type !== 'MANUAL') {
            throw new common_1.BadRequestException('Solo se pueden clonar órdenes manuales');
        }
        const today = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Mexico_City',
        }).format(new Date());
        let createDto;
        try {
            createDto = (0, sales_order_clone_util_1.buildCloneSalesOrderDto)(source, dto, today);
        }
        catch (err) {
            throw new common_1.BadRequestException(err.message);
        }
        return this.create(createDto, tenantId, userId, {
            allowAssignedSellerWithoutPosCode: true,
        });
    }
    async addLineItem(orderId, dto, tenantId, userId) {
        await this.applyChanges(orderId, { added: [dto] }, tenantId, userId);
    }
    async updateLineItem(orderId, lineItemId, dto, tenantId, userId) {
        await this.applyChanges(orderId, { updated: [{ ...dto, id: lineItemId }] }, tenantId, userId);
    }
    async removeLineItem(orderId, lineItemId, tenantId, userId) {
        await this.applyChanges(orderId, { removed: [lineItemId] }, tenantId, userId);
    }
    async applyChanges(orderId, dto, tenantId, userId) {
        const rules = await this.loadRules(tenantId);
        const added = dto.added ?? [];
        const updated = dto.updated ?? [];
        const removed = [...new Set(dto.removed ?? [])];
        const changesLines = added.length + updated.length + removed.length > 0;
        const summary = [];
        let inControlDesk = false;
        let movedToWaiting = false;
        let warehouseIds = [];
        let jobId = null;
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const so = await qr.manager.findOne(sales_order_entity_1.SalesOrder, {
                where: { id: orderId, tenant_id: tenantId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!so) {
                throw new common_1.NotFoundException(`Orden de venta no encontrada: ${orderId}`);
            }
            if (['Cancelada', 'Entregada'].includes(so.general_status)) {
                throw new common_1.BadRequestException(`La orden está ${so.general_status}: ya no se puede modificar.`);
            }
            const activeJob = await this.controlDeskLifecycle.findActiveJob(qr.manager, tenantId, so.id);
            const job = activeJob && activeJob.status !== 'cancelled' ? activeJob : null;
            inControlDesk = !!job;
            jobId = job?.id ?? null;
            if (changesLines) {
                const isPos = so.sales_order_type === 'POS';
                await this.assertLineQuantities(tenantId, [...added, ...updated], isPos, rules);
                await this.assertLineItemsEditable(qr, so, job, rules);
                const labels = await this.changeLabels(qr, so.id, added);
                const current = await qr.manager.find(sales_order_detail_entity_1.SalesOrderDetail, {
                    where: { sales_order_id: so.id },
                    relations: ['batch_allocations'],
                });
                const byId = new Map(current.map((line) => [line.id, line]));
                for (const id of [...removed, ...updated.map((line) => line.id)]) {
                    if (!byId.has(id))
                        throw new common_1.NotFoundException('Un producto ya no está en la orden. Vuelve a abrirla.');
                }
                const removedSet = new Set(removed);
                if (updated.some((line) => removedSet.has(line.id))) {
                    throw new common_1.BadRequestException('Un producto no se puede cambiar y quitar a la vez.');
                }
                if (current.length - removed.length + added.length < 1) {
                    throw new common_1.BadRequestException('La orden debe tener al menos un producto');
                }
                const reallocated = updated.filter((line) => this.lineAllocationChanged(byId.get(line.id), line));
                const deskContext = job
                    ? await this.controlDeskLifecycle.detachDetails(qr.manager, tenantId, so.id, [
                        ...removed,
                        ...reallocated.map((line) => line.id),
                    ])
                    : null;
                const deskNotes = [];
                for (const id of removed) {
                    const line = byId.get(id);
                    if (line.batch_allocations?.length) {
                        await this.fulfillmentService.releaseAllocations(line.batch_allocations, qr.manager);
                    }
                    await qr.manager.delete(sales_order_detail_entity_1.SalesOrderDetail, { id, sales_order_id: so.id });
                    deskNotes.push(`Se quitó ${labels.product(line.product_id)} (${labels.quantity(line.quantity, line.product_uom_id)})`);
                }
                const touchedLines = [];
                const moneyNotes = [];
                for (const change of updated) {
                    const line = byId.get(change.id);
                    const before = { quantity: Number(line.quantity), uom: line.product_uom_id, price: Number(line.unit_price), notes: line.notes };
                    const reallocate = reallocated.includes(change);
                    await this.applyLineChange(qr, so, line, change, reallocate, tenantId);
                    if (reallocate) {
                        touchedLines.push(line);
                        deskNotes.push(`${labels.product(line.product_id)}: ${labels.quantity(before.quantity, before.uom)} → ${labels.quantity(line.quantity, line.product_uom_id)}`);
                    }
                    if ((before.notes ?? '') !== (line.notes ?? '')) {
                        deskNotes.push(`${labels.product(line.product_id)}, nota: ${line.notes || 'sin nota'}`);
                    }
                    if (Math.abs(before.price - Number(line.unit_price)) > 0.000001) {
                        moneyNotes.push(`${labels.product(line.product_id)}: precio ${before.price.toFixed(2)} → ${Number(line.unit_price).toFixed(2)}`);
                    }
                }
                if (added.length) {
                    const saleScope = (0, sale_scope_util_1.resolveSaleScope)(so.sale_scope, isPos);
                    const lineKinds = await this.loadProductKinds(qr, added.map((line) => line.product_id));
                    this.assertLineItemsMatchSaleScope(added, saleScope, lineKinds);
                    const inserted = await this.insertSalesOrderLineItems(qr, so.id, added, userId, tenantId, so.fiscal_configuration_id);
                    touchedLines.push(...inserted);
                    for (const line of inserted) {
                        deskNotes.push(`Se agregó ${labels.product(line.product_id)}, ${labels.quantity(line.quantity, line.product_uom_id)}`);
                    }
                }
                summary.push(...deskNotes, ...moneyNotes);
                await this.recomputeTotals(qr, so.id, tenantId, userId);
                if (so.requires_selection_assembly) {
                    const result = await this.syncDeskAfterChange(qr, so, {
                        hadJob: !!job,
                        started: !!job && (!!job.position_id || (job.tasks ?? []).some((task) => task.status !== 'pending')),
                        deskContext,
                        touchedLines,
                        note: deskNotes.join(' · '),
                        tenantId,
                        userId,
                    });
                    movedToWaiting = result.movedToWaiting;
                    inControlDesk = result.inControlDesk;
                    warehouseIds = result.warehouseIds;
                }
                else {
                    await this.holdManualInventoryIfNeeded(qr, so, touchedLines, userId);
                }
            }
            const patch = {};
            if (dto.customer_id && Number(dto.customer_id) !== Number(so.customer_id)) {
                const change = await this.changeCustomer(qr.manager, so, dto.customer_id);
                Object.assign(patch, change.patch);
                summary.push(change.summary);
            }
            if (dto.expected_delivery_date) {
                const date = dto.expected_delivery_date.slice(0, 10);
                patch.expected_delivery_date = new Date(`${date}T12:00:00`);
                patch.delivery_date_pending = false;
                summary.push(`Entrega: ${(0, sales_order_change_message_util_1.formatChangeDate)(date)}`);
            }
            if (dto.expected_delivery_time !== undefined) {
                patch.expected_delivery_time = dto.expected_delivery_time || null;
                summary.push(`Hora de entrega: ${(0, sales_order_change_message_util_1.formatChangeTime)(dto.expected_delivery_time) || 'sin hora'}`);
            }
            if (dto.notes !== undefined) {
                patch.notes = dto.notes?.trim() || null;
                summary.push(`Notas: ${patch.notes || 'sin notas'}`);
            }
            if (dto.delivery_document !== undefined) {
                patch.delivery_document = dto.delivery_document;
                summary.push(`Sale con: ${dto.delivery_document === 'remission' ? 'remisión' : 'factura'}`);
            }
            if (dto.delivery_payment !== undefined) {
                patch.delivery_payment = dto.delivery_payment;
                const labels = { cash: 'efectivo al chofer', transfer: 'transferencia', credit: 'crédito' };
                summary.push(`Cobro: ${dto.delivery_payment ? labels[dto.delivery_payment] : 'sin indicar'}`);
            }
            if (Object.keys(patch).length) {
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id }, { ...patch, updated_by: userId });
            }
            await qr.commitTransaction();
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
        this.realtime.emitToTenant(tenantId, 'control-desk:changed', {
            source: 'sales-order',
            action: 'order-changed',
            job_id: jobId,
            sales_order_id: orderId,
            warehouse_ids: warehouseIds,
        });
        this.regenerateDocumentoOriginalPreservingLanguage(orderId, tenantId, userId).catch((err) => {
            this.logger.error('[PDF] Error regenerating DOCUMENTO_ORIGINAL after order change:', err);
        });
        return { in_control_desk: inControlDesk, moved_to_waiting: movedToWaiting, summary };
    }
    async changeCustomer(manager, so, customerId) {
        const [facts] = await manager.query(`SELECT
         (SELECT COUNT(*) FROM inv_s_sales_order_payments WHERE sales_order_id = ?)
           + (SELECT COUNT(*) FROM pos_sale_collections WHERE sales_order_id = ?)
           + (SELECT COUNT(*) FROM customer_credit_ledger WHERE sales_order_id = ?) AS payments,
         (SELECT COUNT(*) FROM electronic_invoices
           WHERE tenant_id = ? AND COALESCE(sat_status, '') <> 'Cancelado' AND COALESCE(stamp_status, '') <> 'cancelled'
             AND ((source_module = 'sales_orders' AND source_id = ?)
               OR id IN (SELECT electronic_invoice_id FROM electronic_invoice_orders WHERE sales_order_id = ?))) AS invoices,
         (SELECT COUNT(*) FROM order_documents WHERE sales_order_id = ? AND cancelled_at IS NULL) AS documents,
         (SELECT COUNT(*) FROM shipping_stops WHERE sales_order_id = ?) AS stops`, [so.id, so.id, so.id, so.tenant_id, so.id, so.id, so.id, so.id]);
        const blocked = (0, customer_change_util_1.customerChangeBlock)({
            type: so.sales_order_type,
            status: so.general_status,
            paymentStatus: so.payment_status,
            payments: Number(facts.payments),
            invoices: Number(facts.invoices) + (so.advance_invoice_id ? 1 : 0),
            documents: Number(facts.documents),
            stops: Number(facts.stops),
        });
        if (blocked)
            throw new common_1.BadRequestException(blocked);
        const find = (id) => manager.findOne(customer_entity_1.Customer, { where: { id, tenant_id: so.tenant_id } });
        const previous = await find(so.customer_id);
        const next = await find(customerId);
        if (!next)
            throw new common_1.BadRequestException('Cliente no válido');
        if ((0, pos_sale_collection_mapper_1.isWalkInCustomer)(next))
            throw new common_1.BadRequestException('Elige un cliente registrado.');
        await this.debtLedger.moveOrderToCustomer(manager, so.tenant_id, so.id, next);
        const name = (customer) => [customer?.name, customer?.lastname].filter(Boolean).join(' ').trim() || customer?.company_name || 'sin cliente';
        return {
            patch: {
                customer_id: next.id,
                ...(so.for_shipping && next.default_route_id ? { route_id: next.default_route_id } : {}),
            },
            summary: `Cliente: ${name(previous)} → ${name(next)}`,
        };
    }
    async applyLineChange(qr, so, line, dto, reallocate, tenantId) {
        if (reallocate && line.batch_allocations?.length) {
            await this.fulfillmentService.releaseAllocations(line.batch_allocations, qr.manager);
            line.batch_allocations = [];
        }
        if (dto.quantity !== undefined)
            line.quantity = dto.quantity;
        if (reallocate)
            line.quantity_ordered = null;
        if (dto.unit_price !== undefined)
            line.unit_price = (0, unit_amount_util_1.roundUnitAmount)(dto.unit_price);
        const taxPolicy = await (0, fiscal_tax_policy_util_1.loadFiscalTaxPolicy)(qr.manager, so.fiscal_configuration_id, tenantId);
        if (dto.iva_percentage !== undefined || !taxPolicy.ivaEnabled) {
            line.iva_percentage = (0, fiscal_tax_policy_util_1.clampTaxPercentages)(Number(dto.iva_percentage ?? line.iva_percentage ?? 0), 0, taxPolicy).ivaPercentage;
        }
        if (dto.ieps_percentage !== undefined || !taxPolicy.iepsEnabled) {
            line.ieps_percentage = (0, fiscal_tax_policy_util_1.clampTaxPercentages)(0, Number(dto.ieps_percentage ?? line.ieps_percentage ?? 0), taxPolicy).iepsPercentage;
        }
        if (dto.notes !== undefined)
            line.notes = dto.notes?.trim() || null;
        const productUomRow = await this.resolveProductUom(qr, line.product_id, dto.product_uom_id || line.product_uom_id, tenantId);
        line.product_uom_id = productUomRow.id;
        line.quantity_base_uom = productUomRow.is_base
            ? Number(line.quantity)
            : Number((Number(line.quantity) * (productUomRow.factor || 1)).toFixed(3));
        const discountAmounts = await this.resolveLineDiscountAmounts(tenantId, {
            product_id: line.product_id,
            product_uom_id: productUomRow.id,
            quantity: Number(line.quantity),
            unit_price: Number(line.unit_price),
            discount_percentage: dto.discount_percentage !== undefined
                ? dto.discount_percentage
                : Number(line.discount_percentage || 0),
            product_discount_id: line.product_discount_id ?? undefined,
            iva_percentage: Number(line.iva_percentage || 0),
            ieps_percentage: Number(line.ieps_percentage || 0),
        }, productUomRow.id);
        line.discount_percentage = discountAmounts.discount_percentage;
        line.discount_unit = discountAmounts.discount_unit;
        line.product_discount_id = discountAmounts.product_discount_id;
        this.applyPersistedLineTaxes(line);
        await qr.manager.save(sales_order_detail_entity_1.SalesOrderDetail, line);
    }
    async changeLabels(qr, salesOrderId, added) {
        const productIds = [...new Set(added.map((line) => line.product_id))];
        const rows = await qr.manager.query(`SELECT p.id AS product_id, p.name, pu.id AS uom_id, u.name AS uom
         FROM products p
         JOIN product_uoms pu ON pu.product_id = p.id
         JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE p.id IN (SELECT product_id FROM inv_s_sales_order_details WHERE sales_order_id = ?)
           ${productIds.length ? `OR p.id IN (${productIds.map(() => '?').join(', ')})` : ''}`, [salesOrderId, ...productIds]);
        const names = new Map(rows.map((row) => [row.product_id, row.name]));
        const uoms = new Map(rows.map((row) => [row.uom_id, row.uom]));
        return {
            product: (id) => names.get(id) ?? 'Producto',
            quantity: (value, uomId) => Number(value) > 0
                ? `${parseFloat(Number(value).toFixed(3))} ${uoms.get(uomId) ?? ''}`.trim()
                : `por pesar${uoms.get(uomId) ? ` (${uoms.get(uomId)})` : ''}`,
        };
    }
    async syncDeskAfterChange(qr, so, params) {
        const { tenantId, userId, deskContext, touchedLines } = params;
        if (touchedLines.length)
            await this.holdAvailableLines(qr, so, touchedLines, userId);
        const details = await qr.manager.find(sales_order_detail_entity_1.SalesOrderDetail, { where: { sales_order_id: so.id } });
        const fullyHeld = await this.isFullyHeld(qr, details);
        const setStatus = (general_status) => qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id }, { general_status, updated_by: userId });
        if (params.hadJob && so.general_status === 'Reservada' && !fullyHeld && !params.started) {
            await this.controlDeskLifecycle.dropJob(qr.manager, tenantId, so.id);
            await setStatus('Creada');
            return { inControlDesk: false, movedToWaiting: true, warehouseIds: [] };
        }
        if (params.hadJob && deskContext) {
            const { warehouseIds } = await this.controlDeskLifecycle.attachDetails(qr.manager, deskContext, {
                tenantId,
                userId,
                billingBranchId: so.billing_branch_id ?? deskContext.job.billing_branch_id,
                details: touchedLines,
                note: params.note ? `${control_desk_lifecycle_service_1.DESK_CHANGE_NOTE_PREFIX}${params.note}` : '',
            });
            return { inControlDesk: true, movedToWaiting: false, warehouseIds };
        }
        if (so.general_status === 'Creada' && !fullyHeld) {
            return { inControlDesk: false, movedToWaiting: false, warehouseIds: [] };
        }
        if (so.general_status === 'Creada')
            await setStatus('Reservada');
        await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
            tenantId,
            userId,
            salesOrder: so,
            details,
            requiresSelection: true,
        });
        return { inControlDesk: true, movedToWaiting: false, warehouseIds: [] };
    }
    async isFullyHeld(qr, details) {
        const goods = await this.filterGoodsDetails(qr, details);
        if (!goods.length)
            return true;
        const rows = await qr.manager.query(`SELECT sales_order_detail_id AS id, SUM(quantity_allocated) AS held
         FROM inv_s_sales_order_batch_allocations
        WHERE delivered_at IS NULL AND sales_order_detail_id IN (${goods.map(() => '?').join(', ')})
        GROUP BY sales_order_detail_id`, goods.map((line) => line.id));
        const held = new Map(rows.map((row) => [row.id, Number(row.held)]));
        return goods.every((line) => (held.get(line.id) ?? 0) + 0.001 >= Number(line.quantity_base_uom || 0));
    }
    async holdCreatedOrder(id, tenantId, userId) {
        const so = await this.findOne(id, tenantId);
        if (so.general_status !== 'Creada') {
            throw new common_1.BadRequestException(`La orden ${so.folio} ya está ${so.general_status.toLowerCase()}.`);
        }
        if (!so.requires_selection_assembly) {
            throw new common_1.BadRequestException(`La orden ${so.folio} no pasa por Mesa de Control: surtela desde su detalle.`);
        }
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const details = (0, current_delivery_util_1.applyRedelivery)(await qr.manager.find(sales_order_detail_entity_1.SalesOrderDetail, { where: { sales_order_id: so.id } }), await (0, current_delivery_util_1.openRedelivery)(qr.manager, so.id));
            const goods = await this.filterGoodsDetails(qr, details);
            let fullyHeld = true;
            const lines = [];
            for (const detail of goods) {
                const rows = await qr.manager.query(`SELECT COALESCE(SUM(quantity_allocated), 0) AS held
             FROM inv_s_sales_order_batch_allocations WHERE sales_order_detail_id = ? AND delivered_at IS NULL`, [detail.id]);
                const held = Number(rows[0]?.held ?? 0);
                const needed = Number(detail.quantity_base_uom || 0);
                const remaining = parseFloat((needed - held).toFixed(3));
                let added = 0;
                if (remaining > 0.0005) {
                    const allocations = await this.fulfillmentService.allocateFifo(detail, userId, qr.manager, this.allocationScope(so), remaining, true);
                    added = allocations.reduce((sum, row) => sum + Number(row.quantity_allocated || 0), 0);
                }
                if (held + added + 0.001 < needed)
                    fullyHeld = false;
                lines.push({
                    product_id: detail.product_id,
                    added: parseFloat(added.toFixed(3)),
                    needed,
                    held: parseFloat((held + added).toFixed(3)),
                    base_uom_id: detail.base_uom_id ?? null,
                });
            }
            const ready = goods.length === 0 || fullyHeld;
            if (ready) {
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id, tenant_id: tenantId }, { general_status: 'Reservada', updated_by: userId });
                await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
                    tenantId,
                    userId,
                    salesOrder: { ...so, general_status: 'Reservada' },
                    details,
                    requiresSelection: true,
                });
            }
            await qr.commitTransaction();
            return { id: so.id, folio: so.folio, general_status: ready ? 'Reservada' : 'Creada', fully_held: ready, lines };
        }
        catch (error) {
            await qr.rollbackTransaction();
            throw error;
        }
        finally {
            await qr.release();
        }
    }
    async holdWaitingBackorders(tenantId, userId, productIds) {
        const params = [tenantId];
        let productFilter = '';
        if (productIds?.length) {
            productFilter = `AND EXISTS (SELECT 1 FROM inv_s_sales_order_details d WHERE d.sales_order_id = so.id AND d.product_id IN (${productIds.map(() => '?').join(', ')}))`;
            params.push(...productIds);
        }
        const waiting = await this.dataSource.query(`SELECT so.id FROM inv_s_sales_orders so
        WHERE so.tenant_id = ? AND so.general_status = 'Creada'
          AND (so.backorder_of_id IS NOT NULL OR EXISTS (
            SELECT 1 FROM sales_order_redeliveries rd WHERE rd.sales_order_id = so.id AND rd.status = 'open'))
          AND so.requires_selection_assembly = 1 ${productFilter}
        ORDER BY so.expected_delivery_date ASC, so.created_at ASC`, params);
        const reserved = [];
        for (const row of waiting) {
            try {
                const result = await this.holdCreatedOrder(row.id, tenantId, userId);
                if (result.fully_held)
                    reserved.push(result.folio);
            }
            catch (error) {
                this.logger.warn(`No se pudo apartar la orden por faltante ${row.id}: ${error.message}`);
            }
        }
        return reserved;
    }
    async backorderLinks(id, tenantId) {
        const rows = await this.dataSource.query(`SELECT p.id, p.folio, p.general_status, 'parent' AS relation
           FROM inv_s_sales_orders so JOIN inv_s_sales_orders p ON p.id = so.backorder_of_id
          WHERE so.id = ? AND so.tenant_id = ?
         UNION ALL
         SELECT c.id, c.folio, c.general_status, 'child' AS relation
           FROM inv_s_sales_orders c
          WHERE c.backorder_of_id = ? AND c.tenant_id = ?`, [id, tenantId, id, tenantId]);
        const pick = ({ id: rowId, folio, general_status }) => ({
            id: rowId,
            folio,
            general_status,
        });
        const parent = rows.find((row) => row.relation === 'parent');
        return {
            parent: parent ? pick(parent) : null,
            children: rows.filter((row) => row.relation === 'child').map(pick),
        };
    }
    async listWaitingBackorders(tenantId) {
        const rows = await this.dataSource.query(`SELECT so.id, IF(rd.id IS NULL, so.folio, CONCAT(so.folio, '-R', rd.number)) AS folio, so.general_status,
              DATE_FORMAT(so.expected_delivery_date, '%Y-%m-%d') AS expected_delivery_date,
              IF(rd.id IS NULL, 'shortage', 'redelivery') AS kind,
              so.delivery_date_pending,
              so.total, so.currency, COALESCE(parent.id, so.id) AS backorder_of_id,
              COALESCE(parent.folio, so.folio) AS backorder_of_folio,
              COALESCE(NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''), NULLIF(c.company_name, ''), so.folio) AS customer_name
         FROM inv_s_sales_orders so
         LEFT JOIN inv_s_sales_orders parent ON parent.id = so.backorder_of_id
         LEFT JOIN customers c ON c.id = so.customer_id
         LEFT JOIN sales_order_redeliveries rd ON rd.sales_order_id = so.id AND rd.status = 'open'
        WHERE so.tenant_id = ?
          AND ((so.backorder_of_id IS NOT NULL AND so.general_status = 'Creada')
            OR (rd.id IS NOT NULL AND (so.general_status = 'Creada'
              OR (so.delivery_date_pending = 1 AND so.general_status <> 'Cancelada'))))
        ORDER BY so.delivery_date_pending DESC, so.expected_delivery_date ASC, so.created_at ASC`, [tenantId]);
        const items = rows.map((row) => ({ ...row, delivery_date_pending: Number(row.delivery_date_pending) === 1 }));
        return {
            count: items.length,
            pending_date_count: items.filter((item) => item.delivery_date_pending).length,
            items,
        };
    }
    async setDeliveryDate(id, date, tenantId, userId, time) {
        if (time && !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)) {
            throw new common_1.BadRequestException('La hora de entrega no es válida.');
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
            throw new common_1.BadRequestException('Elige la fecha de entrega.');
        }
        const so = await this.soRepo.findOne({ where: { id, tenant_id: tenantId } });
        if (!so)
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        if (['Cancelada', 'Entregada'].includes(so.general_status)) {
            throw new common_1.BadRequestException(`La orden está ${so.general_status}: ya no se cambia la fecha.`);
        }
        await this.soRepo.update({ id, tenant_id: tenantId }, {
            expected_delivery_date: new Date(`${date}T12:00:00`),
            ...(time !== undefined ? { expected_delivery_time: time || null } : {}),
            delivery_date_pending: false,
            updated_by: userId,
        });
        this.realtime.emitToTenant(tenantId, 'control-desk:changed', { source: 'sales-order', action: 'order-changed', sales_order_id: id });
        this.realtime.emitToTenant(tenantId, 'sales-order:backorder-dated', { id, folio: so.folio });
        return { id, folio: so.folio, expected_delivery_date: date, delivery_date_pending: false };
    }
    async holdAvailableLines(qr, so, details, userId) {
        const goods = await this.filterGoodsDetails(qr, details);
        let fullyHeld = true;
        for (const detail of goods) {
            const allocations = await this.fulfillmentService.allocateFifo(detail, userId, qr.manager, this.allocationScope(so), undefined, true);
            const held = allocations.reduce((sum, row) => sum + Number(row.quantity_allocated || 0), 0);
            const needed = Number(detail.quantity_base_uom || 0);
            if (held + 0.001 < needed) {
                const unstockedSale = so.sales_order_type === 'POS' &&
                    (await this.fulfillmentService.sellsUnstocked(detail.product_id, qr.manager));
                if (!unstockedSale)
                    fullyHeld = false;
            }
        }
        return goods.length === 0 || fullyHeld;
    }
    async holdManualInventoryIfNeeded(qr, so, details, userId) {
        if (so.sales_order_type === 'POS' || so.requires_selection_assembly) {
            return;
        }
        const goods = await this.filterGoodsDetails(qr, details);
        if (!goods.length) {
            return;
        }
        await this.fulfillOrderLines(qr, so.id, { billingBranchId: so.billing_branch_id }, goods, userId, undefined, true);
    }
    async fulfillOrderLines(qr, salesOrderId, scope, lineItems, userId, notes, keepGeneralStatus = false) {
        const goodsDetails = await this.filterGoodsDetails(qr, lineItems);
        if (!goodsDetails.length && !(await this.sellsWithoutInventory(qr, lineItems))) {
            throw new common_1.BadRequestException('Esta orden no tiene líneas de inventario para surtir');
        }
        for (const detail of goodsDetails) {
            await this.fulfillmentService.allocateFifo(detail, userId, qr.manager, scope);
        }
        await qr.manager.update(sales_order_entity_1.SalesOrder, { id: salesOrderId }, {
            ...(keepGeneralStatus ? {} : { general_status: 'Surtida' }),
            ...(notes !== undefined ? { notes } : {}),
            updated_by: userId,
        });
    }
    assertLineItemsMatchSaleScope(lineItems, saleScope, kinds) {
        for (const item of lineItems) {
            const kind = kinds.get(item.product_id);
            if (!kind) {
                throw new common_1.BadRequestException(`Producto no encontrado: ${item.product_id}`);
            }
            (0, sale_scope_util_1.assertItemKindMatchesSaleScope)(saleScope, kind);
        }
    }
    async loadProductKinds(qr, productIds) {
        const map = new Map();
        const uniqueIds = [...new Set(productIds.filter(Boolean))];
        if (!uniqueIds.length) {
            return map;
        }
        const products = await qr.manager.find(product_entity_1.Product, {
            where: { id: (0, typeorm_2.In)(uniqueIds) },
            select: ['id', 'item_kind'],
        });
        for (const product of products) {
            map.set(product.id, product.item_kind ?? product_item_kind_enum_1.ProductItemKind.Goods);
        }
        return map;
    }
    async sellsWithoutInventory(qr, lineItems) {
        const productId = lineItems.find((item) => item.product_id)?.product_id;
        if (!productId)
            return false;
        const rows = await qr.manager.query('SELECT tenant_id FROM products WHERE id = ? LIMIT 1', [productId]);
        const tenantId = rows[0]?.tenant_id;
        if (!tenantId)
            return false;
        return (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => qr.manager.query(sql, params), tenantId, tenant_submodule_util_1.POS_NO_INVENTORY_SUBMODULE);
    }
    async filterGoodsDetails(qr, lineItems) {
        if (lineItems.length && (await this.sellsWithoutInventory(qr, lineItems))) {
            return [];
        }
        const kinds = await this.loadProductKinds(qr, lineItems.map((item) => item.product_id));
        return lineItems.filter((item) => (kinds.get(item.product_id) ?? product_item_kind_enum_1.ProductItemKind.Goods) === product_item_kind_enum_1.ProductItemKind.Goods);
    }
    async insertSalesOrderLineItems(qr, salesOrderId, lineItems, userId, tenantId, fiscalConfigurationId) {
        const taxPolicy = await (0, fiscal_tax_policy_util_1.loadFiscalTaxPolicy)(qr.manager, fiscalConfigurationId || '', tenantId);
        const saved = [];
        for (const item of lineItems) {
            const productUomRow = await this.resolveProductUom(qr, item.product_id, item.product_uom_id, tenantId);
            const discountAmounts = await this.resolveLineDiscountAmounts(tenantId, item, productUomRow.id);
            const line_subtotal = Number(item.quantity) * Number(item.unit_price);
            const line_discount = discountAmounts.line_discount;
            const taxable_subtotal = Math.max(line_subtotal - line_discount, 0);
            const taxes = (0, fiscal_tax_policy_util_1.clampTaxPercentages)(Number(item.iva_percentage || 0), Number(item.ieps_percentage || 0), taxPolicy);
            const iva_pct = taxes.ivaPercentage;
            const ieps_pct = taxes.iepsPercentage;
            const line_iva = (taxable_subtotal * iva_pct) / 100;
            const line_ieps = (taxable_subtotal * ieps_pct) / 100;
            const [baseUomRow] = await qr.manager.query(`SELECT pu.uom_catalog_id FROM product_uoms pu
         WHERE pu.product_id = ? AND pu.is_base = 1 LIMIT 1`, [item.product_id]);
            if (!baseUomRow) {
                throw new common_1.BadRequestException(`UOM base no encontrado para producto: ${item.product_id}`);
            }
            const factor = productUomRow.factor || 1;
            const qty_base = productUomRow.is_base
                ? Number(item.quantity)
                : Number((Number(item.quantity) * factor).toFixed(3));
            const detail = qr.manager.create(sales_order_detail_entity_1.SalesOrderDetail, {
                id: (0, uuid_1.v4)(),
                sales_order_id: salesOrderId,
                product_id: item.product_id,
                product_uom_id: productUomRow.id,
                custom_description: item.custom_description?.trim() || null,
                notes: item.notes?.trim() || null,
                measure: item.measure ? Number(item.measure) : null,
                freight_list_id: item.freight_list_id ?? null,
                quantity: item.quantity,
                quantity_base_uom: qty_base,
                base_uom_id: baseUomRow.uom_catalog_id,
                unit_price: (0, unit_amount_util_1.roundUnitAmount)(item.unit_price),
                discount_percentage: discountAmounts.discount_percentage,
                discount_unit: discountAmounts.discount_unit,
                product_discount_id: discountAmounts.product_discount_id,
                iva_percentage: iva_pct,
                iva_unit: Number(item.quantity) > 0
                    ? line_iva / Number(item.quantity)
                    : (Math.max(Number(item.unit_price) - discountAmounts.discount_unit, 0) * iva_pct) / 100,
                ieps_percentage: ieps_pct,
                ieps_unit: Number(item.quantity) > 0
                    ? line_ieps / Number(item.quantity)
                    : (Math.max(Number(item.unit_price) - discountAmounts.discount_unit, 0) * ieps_pct) / 100,
                created_by: userId,
            });
            await qr.manager.save(sales_order_detail_entity_1.SalesOrderDetail, detail);
            saved.push(detail);
        }
        return saved;
    }
    resolveCanEditLines(status, controlDesk, fullEdit = false) {
        if (fullEdit)
            return EDITABLE_LINE_STATUSES.includes(status ?? '');
        if (status === 'Creada' || status === 'Reservada') {
            return !controlDesk?.position?.id;
        }
        if (status !== 'En Selección') {
            return false;
        }
        if (controlDesk?.position?.id) {
            return false;
        }
        if (!controlDesk) {
            return true;
        }
        if (controlDesk.status && controlDesk.status !== 'released') {
            return false;
        }
        return (controlDesk.progress?.warehouses_done ?? 0) <= 0;
    }
    lineAllocationChanged(line, dto) {
        if (dto.product_uom_id !== undefined && dto.product_uom_id !== line.product_uom_id) {
            return true;
        }
        if (dto.quantity === undefined) {
            return false;
        }
        return Math.abs(Number(dto.quantity) - Number(line.quantity)) > 0.0000001;
    }
    async assertLineItemsEditable(qr, so, job, rules) {
        if (!EDITABLE_LINE_STATUSES.includes(so.general_status)) {
            throw new common_1.BadRequestException(`La orden está ${so.general_status}: sus productos ya no se pueden cambiar.`);
        }
        await this.assertNoRedeliveries(qr.manager, so.id);
        if (!rules.full_edit) {
            this.controlDeskLifecycle.assertJobEditable(job);
            return;
        }
        const invoices = await qr.manager.query(`SELECT 1 FROM electronic_invoices
        WHERE tenant_id = ? AND ((source_module = 'sales_orders' AND source_id = ?)
            OR id IN (SELECT electronic_invoice_id FROM electronic_invoice_orders WHERE tenant_id = ? AND sales_order_id = ?))
          AND tipo_comprobante = 'I' AND ${LIVE_INVOICE_SQL} LIMIT 1`, [so.tenant_id, so.id, so.tenant_id, so.id]);
        if (invoices.length) {
            throw new common_1.BadRequestException('La orden ya tiene factura: cancélala antes de cambiar los productos.');
        }
    }
    async assertNoRedeliveries(manager, salesOrderId) {
        if (await manager.count(sales_order_redelivery_entity_1.SalesOrderRedelivery, { where: { sales_order_id: salesOrderId } })) {
            throw new common_1.BadRequestException('La orden ya tuvo una entrega: sus productos no se pueden cambiar.');
        }
    }
    applyPersistedLineTaxes(line) {
        const qty = Number(line.quantity || 0);
        if (qty <= 0) {
            const unit = Math.max(Number(line.unit_price || 0) - Number(line.discount_unit || 0), 0);
            line.iva_unit = (unit * Number(line.iva_percentage || 0)) / 100;
            line.ieps_unit = (unit * Number(line.ieps_percentage || 0)) / 100;
            return;
        }
        const lineSubtotal = qty * Number(line.unit_price || 0);
        const lineDiscount = qty * Number(line.discount_unit || 0);
        const taxable = Math.max(lineSubtotal - lineDiscount, 0);
        const lineIva = (taxable * Number(line.iva_percentage || 0)) / 100;
        const lineIeps = (taxable * Number(line.ieps_percentage || 0)) / 100;
        line.iva_unit = lineIva / qty;
        line.ieps_unit = lineIeps / qty;
    }
    async recomputeTotals(qr, salesOrderId, tenantId, userId, options = {}) {
        const so = await qr.manager.findOne(sales_order_entity_1.SalesOrder, { where: { id: salesOrderId, tenant_id: tenantId } });
        if (!so) {
            throw new common_1.NotFoundException(`Sales order not found: ${salesOrderId}`);
        }
        const previousTotal = Number(so.total || 0);
        const details = await qr.manager.find(sales_order_detail_entity_1.SalesOrderDetail, { where: { sales_order_id: salesOrderId } });
        let subtotal = 0;
        let discount_total = 0;
        let iva_total = 0;
        let ieps_total = 0;
        for (const detail of details) {
            const qty = Number(detail.quantity || 0);
            const line_subtotal = qty * Number(detail.unit_price || 0);
            const line_discount = qty * Number(detail.discount_unit || 0);
            const taxable_subtotal = Math.max(line_subtotal - line_discount, 0);
            subtotal += line_subtotal;
            discount_total += line_discount;
            iva_total += (taxable_subtotal * Number(detail.iva_percentage || 0)) / 100;
            ieps_total += (taxable_subtotal * Number(detail.ieps_percentage || 0)) / 100;
        }
        so.subtotal = subtotal;
        so.discount_total = discount_total;
        const netSubtotal = subtotal - discount_total;
        if (so.global_discount_id) {
            const discount = await this.globalDiscountService.findByIdForOrder(so.global_discount_id, tenantId);
            so.global_discount_amount = (0, global_discount_util_1.calculateGlobalDiscountAmount)(netSubtotal, discount);
        }
        else {
            so.global_discount_amount = 0;
        }
        so.iva_total = iva_total;
        so.ieps_total = ieps_total;
        so.total = this.computeOrderTotal(subtotal, discount_total, Number(so.global_discount_amount) || 0, iva_total, ieps_total);
        if (!options.skipCreditCheck) {
            await this.assertOrderAdvanceCredit(so, tenantId, previousTotal, Number(so.total || 0));
        }
        await qr.manager.update(sales_order_entity_1.SalesOrder, { id: salesOrderId }, {
            subtotal: so.subtotal,
            discount_total: so.discount_total,
            global_discount_amount: so.global_discount_amount,
            iva_total: so.iva_total,
            ieps_total: so.ieps_total,
            total: so.total,
            updated_by: userId,
        });
    }
    async assertOrderAdvanceCredit(order, tenantId, previousTotal, nextTotal) {
        if (!order.is_credit || !order.customer_id || !order.fiscal_configuration_id) {
            return;
        }
        if (Math.abs(nextTotal - previousTotal) <= 0.009) {
            return;
        }
        const coverage = await this.customerCreditService.advanceCoverageForOrder(tenantId, order.id);
        if (!coverage.hasAdvance) {
            return;
        }
        await this.customerCreditService.assertAdvanceCreditFits({
            tenantId,
            customerId: order.customer_id,
            fiscalConfigurationId: order.fiscal_configuration_id,
            currency: order.currency,
            exchangeRate: Number(order.exchange_rate),
            createdAt: order.created_at,
            previousPending: (0, advance_credit_util_1.advanceCreditPending)(previousTotal, coverage.requested, coverage.paid),
            nextPending: (0, advance_credit_util_1.advanceCreditPending)(nextTotal, coverage.requested, coverage.paid),
        });
    }
    async resolveSalesOrderCustomerId(tenantId, rawCustomerId, isPosSale) {
        if (rawCustomerId != null && Number(rawCustomerId) > 0) {
            const id = Math.floor(Number(rawCustomerId));
            const byId = await this.customerRepo.findOne({
                where: { id, tenant_id: tenantId },
            });
            if (byId) {
                return byId.id;
            }
            const byLegacy = await this.customerRepo.findOne({
                where: { legacy_customer_id: id, tenant_id: tenantId },
            });
            if (byLegacy) {
                return byLegacy.id;
            }
            throw new common_1.BadRequestException('Cliente no válido');
        }
        if (!isPosSale) {
            throw new common_1.BadRequestException('Las órdenes manuales requieren customer_id');
        }
        return this.posShiftsService.resolveWalkInCustomerId(tenantId);
    }
    async regenerateDocumentoOriginal(id, tenantId, userId, language, keepPrevious = false) {
        const salesOrder = await this.findOne(id, tenantId);
        if (!keepPrevious) {
            await this.deleteDocumentsByType(id, SalesOrderService_1.DOC_TYPE_DOCUMENTO_ORIGINAL);
            await this.deleteDocumentsByTypeNames(id, SalesOrderService_1.DOC_TYPE_NAMES_ENTREGA);
        }
        const fullOrder = await this.loadOrderForPdf(id, tenantId);
        if (!fullOrder) {
            throw new common_1.NotFoundException(`Sales order not found: ${id}`);
        }
        const pdfBuffer = await this.pdfService.generatePdf(fullOrder, language, {
            selfInvoice: await this.resolveSelfInvoiceForPdf(fullOrder),
        });
        const uploadResult = await this.pdfService.uploadPdfToS3(fullOrder, pdfBuffer, 'DOCUMENTO_ORIGINAL');
        await this.documentsService.uploadDocument(id, SalesOrderService_1.DOC_TYPE_DOCUMENTO_ORIGINAL, `DOCUMENTO_ORIGINAL_${salesOrder.folio}_${language}.pdf`, uploadResult.s3Key, pdfBuffer.length, 'application/pdf', userId, language);
        await this.generateAndUploadDeliveryPdf(fullOrder, id, userId, language);
        return {
            success: true,
            message: 'DOCUMENTO_ORIGINAL regenerado exitosamente',
            document_language: language,
            keep_previous: keepPrevious,
        };
    }
    async regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId) {
        const language = await this.documentsService.getLastDocumentLanguage(id, SalesOrderService_1.DOC_TYPE_DOCUMENTO_ORIGINAL);
        return this.regenerateDocumentoOriginal(id, tenantId, userId, language);
    }
    async collectionActions(so, tenantId) {
        const branchId = so.billing_branch_id;
        let hasOpenShift = false;
        let onOpenShift = false;
        if (branchId) {
            const caja = await this.posShiftsService.resolveBranchCajaShift(tenantId, branchId);
            hasOpenShift = !!caja.shift && !caja.queued;
            onOpenShift =
                hasOpenShift &&
                    so.pos_daily_shift_id === caja.shift?.id &&
                    so.general_status === 'Surtida';
        }
        const hasCollection = !!(await this.posCollectionRepo.findOne({
            where: { sales_order_id: so.id, tenant_id: tenantId },
        }));
        const hasPayments = (await this.paymentRepo.count({ where: { sales_order_id: so.id } })) > 0;
        const vigentes = await this.electronicInvoiceService.findVigenteBySource(tenantId, 'sales_orders', so.id);
        const actions = (0, quotation_collection_util_1.resolveCollectionActions)({
            fromQuotation: !!so.converted_from_quotation_id,
            generalStatus: so.general_status,
            paymentStatus: so.payment_status,
            salesOrderType: so.sales_order_type,
            onOpenShift,
            hasCollection,
            hasPayments,
            hasVigenteInvoice: vigentes.length > 0,
            hasOpenShift,
        });
        if (actions.canSend && !(await this.manualOrdersGoToCaja(so.fiscal_configuration_id))) {
            return {
                ...actions,
                canSend: false,
                sendBlockedReason: 'Esta razón social no cobra órdenes manuales en caja',
            };
        }
        return actions;
    }
    async manualOrdersGoToCaja(fiscalConfigurationId) {
        if (!fiscalConfigurationId)
            return true;
        const [row] = await this.dataSource.query(`SELECT manual_orders_to_caja AS flag FROM fiscal_configurations WHERE id = ? LIMIT 1`, [fiscalConfigurationId]);
        return row ? Number(row.flag) === 1 : true;
    }
    async describeAdvance(so, tenantId) {
        const configured = Boolean(so.fiscal_configuration?.advance_invoicing_enabled);
        const enabled = await (0, tenant_submodule_util_2.isAdvanceInvoicingEnabled)((sql, params) => this.dataSource.query(sql, params), so.fiscal_configuration);
        let invoice = so.advance_invoice_id
            ? await this.electronicInvoiceService.findOne(so.advance_invoice_id, tenantId).catch(() => null)
            : null;
        if (!invoice) {
            invoice = await this.advanceCfdi.findVigenteAdvance(tenantId, 'sales_orders', so.id);
        }
        const summary = await this.advanceCfdi.summarize(tenantId, invoice);
        const vigente = !!summary && summary.sat_status !== 'Cancelado' && summary.stamp_status !== 'cancelled';
        return {
            enabled,
            summary: vigente ? summary : null,
            canStamp: enabled && so.general_status !== 'Cancelada' && !vigente && !!so.customer?.fiscal_rfc,
            canApply: configured && so.general_status !== 'Cancelada' && !!summary && !summary.applied && vigente,
        };
    }
    async setControlDesk(id, enabled, tenantId, userId) {
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const so = await qr.manager.findOne(sales_order_entity_1.SalesOrder, {
                where: { id, tenant_id: tenantId },
                relations: ['line_items', 'line_items.batch_allocations'],
            });
            if (!so) {
                throw new common_1.NotFoundException('Orden de venta no encontrada');
            }
            if (so.sales_order_type === 'POS' || so.sale_scope === sales_order_sale_scope_enum_1.SalesOrderSaleScope.Services) {
                throw new common_1.BadRequestException('Esta orden no pasa por Mesa de Control');
            }
            await this.assertNoRedeliveries(qr.manager, so.id);
            if (!so.billing_branch_id) {
                throw new common_1.BadRequestException('La orden necesita sucursal para entrar a Mesa de Control');
            }
            const allowed = enabled
                ? ['Reservada', 'En Selección']
                : ['Reservada', 'En Selección'];
            if (!allowed.includes(so.general_status)) {
                throw new common_1.BadRequestException(enabled
                    ? 'Solo una orden Reservada puede entrar a Mesa de Control'
                    : 'Esta orden ya no se puede sacar de Mesa de Control');
            }
            if (enabled && so.requires_selection_assembly && so.general_status === 'En Selección') {
                await qr.commitTransaction();
                return this.findOne(id, tenantId);
            }
            const details = so.line_items ?? [];
            if (enabled) {
                so.requires_selection_assembly = true;
                so.general_status = 'Reservada';
            }
            else {
                const allocations = details.flatMap((line) => line.batch_allocations ?? []);
                if (allocations.length) {
                    await this.fulfillmentService.releaseAllocations(allocations, qr.manager);
                }
                so.requires_selection_assembly = false;
                so.general_status = 'Creada';
            }
            so.updated_by = userId;
            await qr.manager.save(sales_order_entity_1.SalesOrder, so);
            await this.controlDeskLifecycle.syncJobForSalesOrder(qr.manager, {
                tenantId,
                userId,
                salesOrder: so,
                details,
                requiresSelection: enabled,
            });
            if (!enabled) {
                const goods = await this.filterGoodsDetails(qr, details);
                if (goods.length) {
                    await this.fulfillOrderLines(qr, so.id, { billingBranchId: so.billing_branch_id }, goods, userId, undefined, true);
                }
            }
            await qr.commitTransaction();
            return this.findOne(id, tenantId);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async sendToCollection(id, tenantId, userId) {
        const so = await this.findOne(id, tenantId);
        const actions = await this.collectionActions(so, tenantId);
        if (!actions.canSend) {
            throw new common_1.BadRequestException(actions.sendBlockedReason || 'No se puede enviar a cobranza');
        }
        const branchId = so.billing_branch_id;
        if (!branchId) {
            throw new common_1.BadRequestException('La orden no tiene sucursal');
        }
        const caja = await this.posShiftsService.resolveBranchCajaShift(tenantId, branchId);
        if (!caja.shift || caja.queued) {
            throw new common_1.BadRequestException('No hay corte abierto en la sucursal');
        }
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const allocations = (so.line_items ?? []).flatMap((line) => line.batch_allocations ?? []);
            if (!allocations.length) {
                try {
                    await this.fulfillOrderLines(qr, so.id, { billingBranchId: branchId }, so.line_items ?? [], userId, undefined, true);
                }
                catch (error) {
                    const message = error instanceof Error ? error.message : '';
                    if (!message.includes('no tiene líneas de inventario')) {
                        throw error;
                    }
                }
            }
            await qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id }, {
                sales_order_type: 'POS',
                pos_stage: sales_order_pos_stage_enum_1.SalesOrderPosStage.Caja,
                pos_daily_shift_id: caja.shift.id,
                general_status: 'Surtida',
                payment_status: 'Pendiente',
                updated_by: userId,
            });
            await qr.commitTransaction();
            const sent = await this.findOne(id, tenantId);
            this.posShiftsService.notifyCajaArrived({
                tenantId,
                branchId: sent.billing_branch_id,
                id: sent.id,
                kind: 'sale',
                folio: sent.folio,
            });
            return sent;
        }
        catch (error) {
            await qr.rollbackTransaction();
            throw error;
        }
        finally {
            await qr.release();
        }
    }
    async withdrawFromCollection(id, tenantId, userId) {
        const so = await this.findOne(id, tenantId);
        const actions = await this.collectionActions(so, tenantId);
        if (!actions.canWithdraw) {
            throw new common_1.BadRequestException(actions.withdrawBlockedReason || 'No se puede quitar de cobranza');
        }
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            await qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id }, {
                sales_order_type: 'MANUAL',
                pos_stage: null,
                pos_daily_shift_id: null,
                general_status: 'Creada',
                payment_status: 'Pendiente',
                updated_by: userId,
            });
            await qr.commitTransaction();
            return this.findOne(id, tenantId);
        }
        catch (error) {
            await qr.rollbackTransaction();
            throw error;
        }
        finally {
            await qr.release();
        }
    }
    allocationScope(so) {
        if (so.sales_order_type === 'POS' && so.billing_branch_id) {
            return { billingBranchId: so.billing_branch_id };
        }
        if (so.warehouse_id) {
            return { warehouseId: so.warehouse_id };
        }
        return { billingBranchId: so.billing_branch_id };
    }
    async loadCreationFields(tenantId) {
        try {
            const row = await this.dataSource.getRepository(sales_order_creation_settings_entity_1.SalesOrderCreationSettings).findOne({
                where: { tenant_id: tenantId },
            });
            return (0, sales_order_creation_settings_util_1.normalizeSalesOrderCreationFields)(row?.fields);
        }
        catch {
            return (0, sales_order_creation_settings_util_1.normalizeSalesOrderCreationFields)(undefined);
        }
    }
    async loadRules(tenantId) {
        try {
            const row = await this.dataSource.getRepository(sales_order_creation_settings_entity_1.SalesOrderCreationSettings).findOne({
                where: { tenant_id: tenantId },
            });
            return (0, sales_order_rules_util_1.readSalesOrderRules)(row?.fields);
        }
        catch {
            return (0, sales_order_rules_util_1.readSalesOrderRules)(undefined);
        }
    }
    async assertLineQuantities(tenantId, items, isPosSale, rules) {
        const open = (items ?? []).some((item) => item.quantity !== undefined && !(Number(item.quantity) > 0));
        if (!open)
            return;
        if (!isPosSale && (rules ?? (await this.loadRules(tenantId))).allow_zero_quantity)
            return;
        throw new common_1.BadRequestException('La cantidad de cada producto debe ser mayor a cero.');
    }
    async applyCreationDefaults(tenantId, dto, isPosSale) {
        if (isPosSale) {
            if (!dto.expected_delivery_date) {
                throw new common_1.BadRequestException('La fecha de entrega es obligatoria');
            }
            return;
        }
        const fields = await this.loadCreationFields(tenantId);
        if (!dto.expected_delivery_date) {
            const field = fields.expected_delivery_date;
            if (field.visible && field.required) {
                throw new common_1.BadRequestException('La fecha de entrega es obligatoria');
            }
            dto.expected_delivery_date = (0, sales_order_creation_settings_util_1.resolveDeliveryDateDefault)(field.default_value);
        }
        if (!dto.sale_scope && !fields.sale_scope.visible) {
            const value = fields.sale_scope.default_value;
            if (value === 'inventory' || value === 'services' || value === 'combined') {
                dto.sale_scope = value;
            }
        }
        if (!dto.currency && !fields.currency.visible) {
            dto.currency = fields.currency.default_value === 'USD' ? 'USD' : 'MXN';
        }
        if (dto.requires_selection_assembly == null && !fields.requires_selection_assembly.visible) {
            dto.requires_selection_assembly = fields.requires_selection_assembly.default_value === true;
        }
        if (dto.for_shipping == null && !fields.for_shipping.visible) {
            dto.for_shipping = fields.for_shipping.default_value === true;
        }
        if ((dto.notes == null || dto.notes === '') && !fields.notes.visible) {
            const note = fields.notes.default_value;
            if (typeof note === 'string' && note.trim()) {
                dto.notes = note.trim();
            }
        }
    }
    async resolveImplicitBillingBranchId(tenantId, fiscalConfigurationId, userId, fields) {
        const fiscal = await this.dataSource.getRepository(fiscal_configuration_entity_1.FiscalConfiguration).findOne({
            where: { id: fiscalConfigurationId, tenant_id: tenantId },
        });
        if (!fiscal)
            return null;
        const branches = await this.billingBranchRepo.find({
            where: { fiscal_configuration_id: fiscalConfigurationId },
            order: { code: 'ASC' },
        });
        if (!branches.length)
            return null;
        const hidden = !fields.billing_branch_id.visible;
        if (!hidden && branches.length !== 1)
            return null;
        const assignments = await this.dataSource.getRepository(user_billing_branch_entity_1.UserBillingBranch).find({
            where: { tenant_id: tenantId, user_id: userId },
        });
        const primaryId = assignments.find((row) => row.is_primary)?.billing_branch_id ??
            assignments[0]?.billing_branch_id ??
            null;
        const inFiscal = (id) => !!id && branches.some((branch) => branch.id === id);
        if (inFiscal(primaryId))
            return primaryId;
        const assigned = branches.find((branch) => assignments.some((row) => row.billing_branch_id === branch.id));
        if (assigned)
            return assigned.id;
        return branches[0].id;
    }
    async resolveSalesOrderLocation(tenantId, dto, isPosSale, userId) {
        if (isPosSale) {
            if (!dto.warehouse_id) {
                throw new common_1.BadRequestException('Las ventas POS requieren warehouse_id');
            }
            const warehouse = await this.warehouseRepo.findOne({
                where: { id: dto.warehouse_id, tenant_id: tenantId },
                relations: ['billing_branch'],
            });
            if (!warehouse) {
                throw new common_1.BadRequestException('Almacén no encontrado');
            }
            const branch = warehouse.billing_branch;
            if (!branch) {
                throw new common_1.BadRequestException('El almacén no pertenece a ninguna sucursal');
            }
            const billingBranchId = dto.billing_branch_id ?? branch.id;
            if (billingBranchId !== branch.id) {
                throw new common_1.BadRequestException('El almacén no pertenece a la sucursal seleccionada');
            }
            if (branch.fiscal_configuration_id !== dto.fiscal_configuration_id) {
                throw new common_1.BadRequestException('La sucursal del almacén no pertenece a la razón social seleccionada');
            }
            return {
                fiscalConfigurationId: dto.fiscal_configuration_id,
                billingBranchId,
                warehouseId: warehouse.id,
            };
        }
        let billingBranchId = dto.billing_branch_id ?? null;
        let warehouseId = dto.warehouse_id ?? null;
        if (!billingBranchId && warehouseId) {
            const warehouse = await this.warehouseRepo.findOne({
                where: { id: warehouseId, tenant_id: tenantId },
            });
            if (!warehouse) {
                throw new common_1.BadRequestException('Almacén no encontrado');
            }
            if (!warehouse.billing_branch_id) {
                throw new common_1.BadRequestException('El almacén no pertenece a ninguna sucursal');
            }
            billingBranchId = warehouse.billing_branch_id;
        }
        if (!billingBranchId && userId) {
            const fields = await this.loadCreationFields(tenantId);
            billingBranchId = await this.resolveImplicitBillingBranchId(tenantId, dto.fiscal_configuration_id, userId, fields);
        }
        if (!billingBranchId) {
            throw new common_1.BadRequestException('La sucursal es obligatoria');
        }
        const branch = await this.billingBranchRepo.findOne({
            where: { id: billingBranchId },
            relations: ['fiscal_configuration'],
        });
        if (!branch || branch.fiscal_configuration?.tenant_id !== tenantId) {
            throw new common_1.BadRequestException('Sucursal no encontrada');
        }
        if (branch.fiscal_configuration_id !== dto.fiscal_configuration_id) {
            throw new common_1.BadRequestException('La sucursal no pertenece a la razón social seleccionada');
        }
        if (warehouseId) {
            const warehouse = await this.warehouseRepo.findOne({
                where: { id: warehouseId, tenant_id: tenantId },
            });
            if (!warehouse) {
                throw new common_1.BadRequestException('Almacén no encontrado');
            }
            if (warehouse.billing_branch_id !== billingBranchId) {
                throw new common_1.BadRequestException('El almacén no pertenece a la sucursal seleccionada');
            }
        }
        return {
            fiscalConfigurationId: dto.fiscal_configuration_id,
            billingBranchId,
            warehouseId,
        };
    }
};
exports.SalesOrderService = SalesOrderService;
exports.SalesOrderService = SalesOrderService = SalesOrderService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sales_order_entity_1.SalesOrder)),
    __param(1, (0, typeorm_1.InjectRepository)(sales_order_detail_entity_1.SalesOrderDetail)),
    __param(2, (0, typeorm_1.InjectRepository)(sales_order_batch_allocation_entity_1.SalesOrderBatchAllocation)),
    __param(6, (0, common_1.Inject)((0, common_1.forwardRef)(() => pos_shifts_service_1.PosShiftsService))),
    __param(13, (0, typeorm_1.InjectRepository)(pos_sale_collection_entity_1.PosSaleCollection)),
    __param(14, (0, typeorm_1.InjectRepository)(sales_order_payment_entity_1.SalesOrderPayment)),
    __param(15, (0, typeorm_1.InjectRepository)(sales_order_payment_document_entity_1.SalesOrderPaymentDocument)),
    __param(16, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(17, (0, typeorm_1.InjectRepository)(customer_entity_1.Customer)),
    __param(18, (0, typeorm_1.InjectRepository)(billing_branch_entity_1.BillingBranch)),
    __param(19, (0, typeorm_1.InjectRepository)(warehouse_entity_1.Warehouse)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        sales_order_folio_service_1.SalesOrderFolioService,
        sales_order_fulfillment_service_1.SalesOrderFulfillmentService,
        typeorm_2.DataSource,
        pos_shifts_service_1.PosShiftsService,
        product_discount_service_1.ProductDiscountService,
        global_discount_service_1.GlobalDiscountService,
        sales_order_pdf_service_1.SalesOrderPdfService,
        sales_order_documents_service_1.SalesOrderDocumentsService,
        sales_order_pos_receipt_service_1.SalesOrderPosReceiptService,
        s3_service_1.S3Service,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        electronic_invoice_service_1.ElectronicInvoiceService,
        advance_cfdi_service_1.AdvanceCfdiService,
        control_desk_lifecycle_service_1.ControlDeskLifecycleService,
        warehouse_control_service_1.WarehouseControlService,
        customer_debt_ledger_service_1.CustomerDebtLedgerService,
        exchange_rate_service_1.ExchangeRateService,
        customer_credit_service_1.CustomerCreditService,
        realtime_gateway_1.RealtimeGateway,
        control_desk_settings_service_1.ControlDeskSettingsService])
], SalesOrderService);
//# sourceMappingURL=sales-order.service.js.map