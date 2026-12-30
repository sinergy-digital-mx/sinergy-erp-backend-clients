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
exports.SalesOrderController = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const advances_pos_only_util_1 = require("../../billing/utils/advances-pos-only.util");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const tenant_module_validation_guard_1 = require("../../auth/tenant-module-validation.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const jwt_permission_guard_1 = require("../../rbac/guards/jwt-permission.guard");
const sales_order_permissions_1 = require("../constants/sales-order-permissions");
const sales_order_service_1 = require("../services/sales-order.service");
const sales_order_documents_service_1 = require("../services/sales-order-documents.service");
const sales_order_pos_receipt_service_1 = require("../services/sales-order-pos-receipt.service");
const sales_order_export_service_1 = require("../services/sales-order-export.service");
const sales_order_invoicing_service_1 = require("../services/sales-order-invoicing.service");
const sales_order_invoice_email_service_1 = require("../services/sales-order-invoice-email.service");
const shippings_service_1 = require("../../shippings/shippings.service");
const jwt_permission_util_1 = require("../../rbac/utils/jwt-permission.util");
const pos_price_discount_util_1 = require("../../pos-shifts/utils/pos-price-discount.util");
const cancel_electronic_invoice_dto_1 = require("../../electronic-invoicing/dto/cancel-electronic-invoice.dto");
const stamp_sales_order_invoice_dto_1 = require("../dto/stamp-sales-order-invoice.dto");
const stamp_sales_order_credit_note_dto_1 = require("../dto/stamp-sales-order-credit-note.dto");
const stamp_advance_invoice_dto_1 = require("../../electronic-invoicing/dto/stamp-advance-invoice.dto");
const stamp_payment_complement_dto_1 = require("../dto/stamp-payment-complement.dto");
const apply_advance_invoice_dto_1 = require("../../electronic-invoicing/dto/apply-advance-invoice.dto");
const inventory_service_1 = require("../../inventory/inventory.service");
const sales_order_products_picker_service_1 = require("../services/sales-order-products-picker.service");
const dto_1 = require("../dto");
const sales_order_creation_settings_service_1 = require("../services/sales-order-creation-settings.service");
const product_movement_history_service_1 = require("../services/product-movement-history.service");
const sales_order_confirmation_service_1 = require("../services/sales-order-confirmation.service");
const send_order_confirmation_dto_1 = require("../dto/send-order-confirmation.dto");
const sales_order_change_notice_service_1 = require("../services/sales-order-change-notice.service");
const sales_order_redelivery_service_1 = require("../services/sales-order-redelivery.service");
const sales_order_stock_wait_service_1 = require("../services/sales-order-stock-wait.service");
const update_sales_order_stock_policy_dto_1 = require("../dto/update-sales-order-stock-policy.dto");
const customer_options_service_1 = require("../services/customer-options.service");
const pos_cancellations_service_1 = require("../../pos-cancellations/pos-cancellations.service");
const update_manual_caja_settings_dto_1 = require("../dto/update-manual-caja-settings.dto");
let SalesOrderController = class SalesOrderController {
    salesOrderService;
    documentsService;
    posReceiptService;
    inventoryService;
    productsPicker;
    exportService;
    invoicingService;
    invoiceEmailService;
    shippingsService;
    creationSettings;
    stockWait;
    redeliveries;
    changeNotice;
    confirmations;
    productMovements;
    dataSource;
    customerOptions;
    cancellations;
    constructor(salesOrderService, documentsService, posReceiptService, inventoryService, productsPicker, exportService, invoicingService, invoiceEmailService, shippingsService, creationSettings, stockWait, redeliveries, changeNotice, confirmations, productMovements, dataSource, customerOptions, cancellations) {
        this.salesOrderService = salesOrderService;
        this.documentsService = documentsService;
        this.posReceiptService = posReceiptService;
        this.inventoryService = inventoryService;
        this.productsPicker = productsPicker;
        this.exportService = exportService;
        this.invoicingService = invoicingService;
        this.invoiceEmailService = invoiceEmailService;
        this.shippingsService = shippingsService;
        this.creationSettings = creationSettings;
        this.stockWait = stockWait;
        this.redeliveries = redeliveries;
        this.changeNotice = changeNotice;
        this.confirmations = confirmations;
        this.productMovements = productMovements;
        this.dataSource = dataSource;
        this.customerOptions = customerOptions;
        this.cancellations = cancellations;
    }
    async getSalesTrend(filters, req) {
        this.assertCanViewSalesStats(req.user);
        return this.salesOrderService.getSalesTrend(req.user.tenant_id, filters);
    }
    getOperationStats(filters, req) {
        if (!(0, jwt_permission_util_1.userHasJwtPermission)(req.user, 'sales_orders', 'ViewOperationStats')) {
            throw new common_1.ForbiddenException('No tienes permiso para ver el resumen de operación');
        }
        return this.salesOrderService.getOperationStats(req.user.tenant_id, filters);
    }
    getCustomerOptions(search, req) {
        return this.customerOptions.search(req.user.tenant_id, String(search ?? ''));
    }
    getNoticeGroups(req) {
        return this.changeNotice.groups(req.user.tenant_id);
    }
    getConfirmationGroups(req) {
        return this.confirmations.groups(req.user.tenant_id);
    }
    getConfirmation(id, req) {
        return this.confirmations.compose(id, req.user.tenant_id);
    }
    sendConfirmation(id, dto, req) {
        return this.confirmations.send(id, dto, req.user.tenant_id, req.user.id);
    }
    getCustomerPurchases(productId, customerId, req) {
        return this.productMovements.customerPurchases(req.user.tenant_id, productId, customerId);
    }
    getProductMovements(productId, customerId, excludeOrderId, req) {
        return this.productMovements.find(req.user.tenant_id, productId, {
            customerId: Number(customerId) > 0 ? Number(customerId) : null,
            excludeOrderId: excludeOrderId || null,
            includePurchases: (0, jwt_permission_util_1.userHasJwtPermission)(req.user, 'purchase_orders', 'Read'),
        });
    }
    getCreationSettings(req) {
        return this.creationSettings.get(req.user.tenant_id);
    }
    updateCreationSettings(dto, req) {
        if (!(0, jwt_permission_util_1.userHasJwtPermission)(req.user, 'sales_orders', 'Update')) {
            throw new common_1.ForbiddenException('No puedes cambiar la configuración de órdenes de venta');
        }
        return this.creationSettings.update(req.user.tenant_id, req.user.id, dto.fields);
    }
    updateStockPolicy(dto, req) {
        if (!(0, jwt_permission_util_1.userHasJwtPermission)(req.user, 'sales_orders', 'Update')) {
            throw new common_1.ForbiddenException('No puedes cambiar la configuración de órdenes de venta');
        }
        return this.creationSettings.updateStockPolicy(req.user.tenant_id, req.user.id, dto.allow_out_of_stock);
    }
    updateRules(body, req) {
        if (!(0, jwt_permission_util_1.userHasJwtPermission)(req.user, 'sales_orders', 'Update')) {
            throw new common_1.ForbiddenException('No puedes cambiar la configuración de órdenes de venta');
        }
        return this.creationSettings.updateRules(req.user.tenant_id, req.user.id, body);
    }
    updateManualCajaSettings(dto, req) {
        if (!(0, jwt_permission_util_1.userHasJwtPermission)(req.user, 'sales_orders', 'Update')) {
            throw new common_1.ForbiddenException('No puedes cambiar la configuración de órdenes de venta');
        }
        return this.creationSettings.updateManualCaja(req.user.tenant_id, dto.items);
    }
    async create(dto, req) {
        if (dto.sales_order_type === 'POS') {
            (0, pos_price_discount_util_1.assertPosPriceDiscountAllowed)(req.user, dto.line_items);
        }
        const order = await this.salesOrderService.createWithSpecialOrders(dto, req.user.tenant_id, req.user.id);
        if (order?.general_status === 'Creada' && order.requires_selection_assembly) {
            void this.stockWait
                .logWaiting(req.user.tenant_id, req.user.id, { id: order.id, folio: order.folio })
                .catch(() => undefined);
        }
        return order;
    }
    async pendingSpecialOrderSales(req) {
        return this.salesOrderService.pendingSpecialOrderSales(req.user.tenant_id);
    }
    async markSpecialOrderPurchased(id, req) {
        return this.salesOrderService.markSpecialOrderPurchased(id, req.user.tenant_id, req.user.id);
    }
    async clone(id, dto, req) {
        return this.salesOrderService.cloneOrder(id, dto, req.user.tenant_id, req.user.id);
    }
    async replace(id, dto, req) {
        return this.salesOrderService.replace(id, dto, req.user.tenant_id, req.user.id);
    }
    async addLineItem(id, dto, req) {
        await this.salesOrderService.addLineItem(id, dto, req.user.tenant_id, req.user.id);
        return this.findOne(id, req);
    }
    async applyChanges(id, dto, req) {
        const { tenant_id: tenantId, id: userId } = req.user;
        const result = await this.salesOrderService.applyChanges(id, dto, tenantId, userId);
        const notice = dto.notify_group
            ? await this.changeNotice.send(id, result.summary, dto.notify_group, tenantId, userId)
            : null;
        return { ...result, notice };
    }
    async updateLineItem(orderId, lineItemId, dto, req) {
        await this.salesOrderService.updateLineItem(orderId, lineItemId, dto, req.user.tenant_id, req.user.id);
        return this.findOne(orderId, req);
    }
    async removeLineItem(orderId, lineItemId, req) {
        await this.salesOrderService.removeLineItem(orderId, lineItemId, req.user.tenant_id, req.user.id);
        return this.findOne(orderId, req);
    }
    async updateNotes(id, dto, req) {
        return this.salesOrderService.updateNotes(id, dto, req.user.tenant_id, req.user.id);
    }
    async updateForShipping(id, dto, req) {
        return this.salesOrderService.updateForShipping(id, dto.for_shipping, req.user.tenant_id, req.user.id);
    }
    async updateSeller(id, dto, req) {
        await this.salesOrderService.updateSeller(id, dto.seller_user_id, req.user.tenant_id, req.user.id);
        return this.findOne(id, req);
    }
    async updateAssignedSeller(id, dto, req) {
        await this.salesOrderService.updateAssignedSeller(id, dto.assigned_seller_user_id, req.user.tenant_id, req.user.id);
        return this.findOne(id, req);
    }
    async getPayments(id, req) {
        return this.salesOrderService.getPayments(id, req.user.tenant_id);
    }
    async getPaymentQuote(id, date, req) {
        return this.salesOrderService.getPaymentQuote(id, req.user.tenant_id, date || undefined);
    }
    async createPayment(id, dto, req) {
        return this.salesOrderService.createPayment(id, dto, req.user.tenant_id, req.user.id, 'manual');
    }
    async deletePayment(id, paymentId, req) {
        return this.salesOrderService.deletePayment(id, paymentId, req.user.tenant_id, req.user.id);
    }
    async getPaymentDocuments(id, paymentId, req) {
        return this.salesOrderService.getPaymentDocuments(id, paymentId, req.user.tenant_id);
    }
    async uploadPaymentDocument(id, paymentId, file, notes, req) {
        if (!file) {
            throw new common_1.BadRequestException('El archivo es obligatorio');
        }
        const allowed = [
            'application/pdf',
            'image/jpeg',
            'image/jpg',
            'image/png',
            'image/heic',
            'image/heif',
        ];
        if (!allowed.includes(file.mimetype)) {
            throw new common_1.BadRequestException('Tipo no permitido. Use PDF, JPEG, PNG o HEIC');
        }
        if (file.size > 10 * 1024 * 1024) {
            throw new common_1.BadRequestException('El archivo no puede superar 10MB');
        }
        return this.salesOrderService.uploadPaymentDocument(id, paymentId, req.user.tenant_id, req.user.id, file, notes);
    }
    async deletePaymentDocument(id, paymentId, documentId, req) {
        return this.salesOrderService.deletePaymentDocument(id, paymentId, documentId, req.user.tenant_id);
    }
    async attachManualInvoiceFiles(id, invoiceId, files, body, req) {
        return this.invoicingService.attachManualFiles(id, invoiceId, req.user.tenant_id, { xml: files?.xml?.[0], pdf: files?.pdf?.[0] }, body?.owner_confirmed === '1');
    }
    async unlinkManualInvoice(id, invoiceId, req) {
        await this.invoicingService.unlinkManualInvoice(id, invoiceId, req.user.tenant_id);
    }
    async registerExistingInvoice(id, files, body, req) {
        return this.invoicingService.registerExistingInvoice(id, req.user.tenant_id, req.user.id, { xml: files?.xml?.[0], pdf: files?.pdf?.[0] }, body?.uuid?.trim() || undefined, body?.owner_confirmed === '1');
    }
    async getInvoices(id, req) {
        return this.invoicingService.listInvoices(id, req.user.tenant_id);
    }
    async getPaymentComplement(id, req) {
        return this.invoicingService.getPaymentComplementStatus(id, req.user.tenant_id);
    }
    async stampPaymentComplement(id, dto, req) {
        return this.invoicingService.stampPaymentComplement(id, req.user.tenant_id, req.user.id, dto.environment);
    }
    async stampInvoice(id, dto, req) {
        return this.invoicingService.stampInvoice(id, req.user.tenant_id, req.user.id, dto);
    }
    async stampAdvance(id, dto, req) {
        await (0, advances_pos_only_util_1.assertAdvanceActionOutsidePos)(this.dataSource, 'sales_order', id, req.user.tenant_id);
        return this.invoicingService.stampAdvance(id, req.user.tenant_id, req.user.id, dto);
    }
    async applyAdvance(id, dto, req) {
        await (0, advances_pos_only_util_1.assertAdvanceActionOutsidePos)(this.dataSource, 'sales_order', id, req.user.tenant_id);
        return this.invoicingService.applyAdvance(id, req.user.tenant_id, req.user.id, dto);
    }
    async stampCreditNote(id, invoiceId, dto, req) {
        return this.invoicingService.stampCreditNote(id, invoiceId, req.user.tenant_id, req.user.id, dto);
    }
    async cancelInvoice(id, invoiceId, dto, req) {
        return this.invoicingService.cancelInvoice(id, invoiceId, req.user.tenant_id, req.user.id, dto);
    }
    async syncInvoiceSat(id, invoiceId, req) {
        return this.invoicingService.syncInvoiceSat(id, invoiceId, req.user.tenant_id, req.user.id);
    }
    async getInvoicePdf(id, invoiceId, regenerate, preview, req) {
        return this.invoicingService.getInvoicePdf(id, invoiceId, req.user.tenant_id, regenerate === 'true' || regenerate === '1', preview === 'true' || preview === '1');
    }
    async getInvoiceXml(id, invoiceId, req, res) {
        const { xml, fileName } = await this.invoicingService.getInvoiceXml(id, invoiceId, req.user.tenant_id);
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.send(xml);
    }
    async getInvoiceEmailCompose(id, invoiceId, req) {
        return this.invoiceEmailService.getCompose(id, invoiceId, req.user.tenant_id);
    }
    async sendInvoiceEmail(id, invoiceId, dto, req) {
        return this.invoiceEmailService.send(id, invoiceId, dto, req.user.tenant_id, req.user.id);
    }
    async getInvoiceWhatsappCompose(id, invoiceId, req) {
        return this.invoiceEmailService.getWhatsappCompose(id, invoiceId, req.user.tenant_id);
    }
    async sendInvoiceWhatsapp(id, invoiceId, dto, req) {
        return this.invoiceEmailService.sendWhatsapp(id, invoiceId, dto, req.user.tenant_id, req.user.id);
    }
    async listInvoiceEmails(id, req) {
        return this.invoiceEmailService.list(id, req.user.tenant_id);
    }
    async findAll(filters, req) {
        const includeStats = (0, jwt_permission_util_1.userHasJwtPermission)(req.user, 'sales_orders', 'ViewStats');
        return this.salesOrderService.findAll(req.user.tenant_id, filters, { includeStats });
    }
    async exportHeadersExcel(filters, req, res) {
        const buffer = await this.exportService.exportHeaders(req.user.tenant_id, filters);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${this.exportService.getHeadersFilename()}"`);
        res.send(buffer);
    }
    async exportDetailsExcel(filters, req, res) {
        const buffer = await this.exportService.exportDetails(req.user.tenant_id, filters);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${this.exportService.getDetailsFilename(filters.created_from, filters.created_to)}"`);
        res.send(buffer);
    }
    async getProductsSummary(query, req) {
        const specialOrders = Array.isArray(req.user?.features) && req.user.features.includes('special_orders');
        const outOfStock = specialOrders || (await this.creationSettings.isOutOfStockAllowed(req.user.tenant_id));
        return this.productsPicker.getSummary(req.user.tenant_id, query, outOfStock ? { includeOutOfStock: true } : undefined);
    }
    async getInvoiceEmailTemplate(req) {
        return this.invoiceEmailService.getTemplate(req.user.tenant_id);
    }
    async updateInvoiceEmailTemplate(dto, req) {
        return this.invoiceEmailService.updateTemplate(req.user.tenant_id, req.user.id, dto);
    }
    async getWarehouseProductsSummary(warehouseId, req) {
        return this.inventoryService.getInventorySummary(req.user.tenant_id, {
            warehouse_id: warehouseId,
            only_available: true,
            page: 1,
            limit: 500,
        });
    }
    async regenerateDocumentoOriginal(id, dto, req) {
        return this.salesOrderService.regenerateDocumentoOriginal(id, req.user.tenant_id, req.user.id, dto.language, dto.keep_previous ?? false);
    }
    async getTicketRecibo(id, req) {
        const receipt = await this.posReceiptService.reprintPosTicket(req.user.tenant_id, id);
        return {
            success: true,
            message: 'Ticket existente listo para imprimir',
            regenerated: false,
            receipt,
        };
    }
    async reprintTicketRecibo(id, req) {
        const receipt = await this.posReceiptService.reprintPosTicket(req.user.tenant_id, id);
        return {
            success: true,
            message: 'Ticket existente listo para imprimir',
            regenerated: false,
            receipt,
        };
    }
    async regenerateTicketRecibo(id, req) {
        const receipt = await this.posReceiptService.regeneratePosTicket(req.user.tenant_id, id, req.user.id);
        const documents = await this.documentsService.getDocuments(id);
        return {
            success: true,
            message: 'TICKET / RECIBO regenerado exitosamente',
            regenerated: true,
            receipt,
            documents,
        };
    }
    async downloadTicketReciboPdf(id, req, res) {
        const { buffer, fileName, generated } = await this.posReceiptService.getPosTicketPdf(req.user.tenant_id, id, req.user.id);
        if (generated) {
            res.setHeader('X-Ticket-Generated', '1');
        }
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.send(buffer);
    }
    async downloadTicketReciboRaw(id, req, res) {
        const { buffer, fileName } = await this.posReceiptService.getPosTicketRawBuffer(req.user.tenant_id, id);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
        res.send(buffer);
    }
    async waitingBackorders(req) {
        return this.salesOrderService.listWaitingBackorders(req.user.tenant_id);
    }
    async findOne(id, req, filters = {}) {
        if (id === 'sales-trend') {
            this.assertCanViewSalesStats(req.user);
            return this.salesOrderService.getSalesTrend(req.user.tenant_id, filters);
        }
        const detail = await this.salesOrderService.findOneDetail(id, req.user.tenant_id);
        const documents = await this.documentsService.getDocuments(id);
        const shipping = await this.shippingsService.getShippingSummaryForOrder(id, req.user.tenant_id);
        const lineItems = (detail.sales_order.line_items ?? []).map((lineItem) => ({
            ...lineItem,
            uom_name: lineItem.product_uom?.uom?.name ?? null,
            base_uom_name: lineItem.base_uom?.name ?? null,
        }));
        return {
            data: {
                header: detail.header,
                line_items: lineItems,
                documents,
                pos_collection: detail.pos_collection,
                payment_display: detail.payment_display,
                payments: detail.payments,
                payments_summary: detail.payments_summary,
                discount_summary: detail.discount_summary,
                applied_line_discounts: detail.applied_line_discounts,
                applied_global_discount: detail.applied_global_discount,
                shipping,
                redeliveries: await this.redeliveries.forOrder(id, req.user.tenant_id),
                backorder_links: await this.salesOrderService.backorderLinks(id, req.user.tenant_id),
            },
        };
    }
    async setDeliveryDate(id, body, req) {
        const time = body?.expected_delivery_time === undefined ? undefined : String(body.expected_delivery_time || '');
        return this.salesOrderService.setDeliveryDate(id, String(body?.expected_delivery_date || ''), req.user.tenant_id, req.user.id, time);
    }
    async cancelRedelivery(id, req) {
        return this.redeliveries.cancelOpen(id, req.user.tenant_id, req.user.id);
    }
    async applyDeliveryDrops(id, req) {
        return this.redeliveries.applyPendingDrops(id, req.user.tenant_id, req.user.id);
    }
    async holdStock(id, req) {
        return this.salesOrderService.holdCreatedOrder(id, req.user.tenant_id, req.user.id);
    }
    async fulfill(id, dto, req) {
        return this.salesOrderService.fulfill(id, dto, req.user.tenant_id, req.user.id);
    }
    async cancelPost(id, req) {
        return this.cancelAndOfferStock(id, req);
    }
    async setControlDesk(id, body, req) {
        return this.salesOrderService.setControlDesk(id, body?.enabled !== false, req.user.tenant_id, req.user.id);
    }
    async sendToCollection(id, req) {
        return this.salesOrderService.sendToCollection(id, req.user.tenant_id, req.user.id);
    }
    async withdrawFromCollection(id, req) {
        return this.salesOrderService.withdrawFromCollection(id, req.user.tenant_id, req.user.id);
    }
    async cancel(id, req) {
        return this.cancelAndOfferStock(id, req);
    }
    async cancelAndOfferStock(id, req) {
        const tenantId = req.user.tenant_id;
        await this.cancellations.assertCanCancel(req.user);
        const before = await this.salesOrderService.findOne(id, tenantId);
        const released = (before.line_items ?? []).map((line) => ({
            product_id: line.product_id,
            base_uom_id: line.base_uom_id ?? null,
            quantity: (line.batch_allocations ?? []).reduce((sum, row) => sum + Number(row.quantity_allocated || 0), 0),
        }));
        const result = await this.salesOrderService.cancel(id, tenantId, req.user.id);
        await this.cancellations.recordCancelled(req.user, { sales_order_id: id });
        void this.stockWait
            .afterRelease(tenantId, req.user.id, { id: before.id, folio: before.folio }, released)
            .catch(() => undefined);
        return result;
    }
    assertCanViewSalesStats(user) {
        if (!(0, jwt_permission_util_1.userHasJwtPermission)(user, 'sales_orders', 'ViewStats')) {
            throw new common_1.ForbiddenException('No tienes permiso para ver el resumen de ventas');
        }
    }
};
exports.SalesOrderController = SalesOrderController;
__decorate([
    (0, common_1.Get)('sales-trend'),
    (0, swagger_1.ApiOperation)({
        summary: 'Ventas de los últimos 12 meses con los filtros del listado',
        description: 'Permiso sales_orders:ViewStats. Sin él no se entrega el resumen.',
    }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.QuerySalesOrderDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getSalesTrend", null);
__decorate([
    (0, common_1.Get)('operation-stats'),
    (0, swagger_1.ApiOperation)({
        summary: 'Órdenes por atender con los filtros del listado',
        description: 'Permiso sales_orders:ViewOperationStats.',
    }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.QuerySalesOrderDto, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "getOperationStats", null);
__decorate([
    (0, common_1.Get)('customer-options'),
    (0, swagger_1.ApiOperation)({ summary: 'Clientes y razones sociales para el filtro del listado' }),
    __param(0, (0, common_1.Query)('search')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "getCustomerOptions", null);
__decorate([
    (0, common_1.Get)('notice-groups'),
    (0, swagger_1.ApiOperation)({ summary: 'Grupos de WhatsApp para avisar cambios de la orden' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "getNoticeGroups", null);
__decorate([
    (0, common_1.Get)('confirmation-groups'),
    (0, swagger_1.ApiOperation)({ summary: 'Grupos de WhatsApp a los que se puede mandar la confirmación' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "getConfirmationGroups", null);
__decorate([
    (0, common_1.Get)(':id/confirmation'),
    (0, swagger_1.ApiOperation)({ summary: 'Destino y documentos para confirmar la orden al cliente' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "getConfirmation", null);
__decorate([
    (0, common_1.Post)(':id/confirmation'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Mandar la confirmación al cliente por WhatsApp, correo o ambos' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, send_order_confirmation_dto_1.SendOrderConfirmationDto, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "sendConfirmation", null);
__decorate([
    (0, common_1.Get)('product-movements/:productId/customers/:customerId'),
    (0, swagger_1.ApiOperation)({ summary: 'Últimas 10 compras de un producto hechas por un cliente, con su precio' }),
    __param(0, (0, common_1.Param)('productId')),
    __param(1, (0, common_1.Param)('customerId', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "getCustomerPurchases", null);
__decorate([
    (0, common_1.Get)('product-movements/:productId'),
    (0, swagger_1.ApiOperation)({
        summary: 'Últimos movimientos de un producto',
        description: 'Ventas al cliente, ventas en general y, con permiso purchase_orders:Read, compras. Para capturar la orden.',
    }),
    __param(0, (0, common_1.Param)('productId')),
    __param(1, (0, common_1.Query)('customer_id')),
    __param(2, (0, common_1.Query)('exclude_order_id')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "getProductMovements", null);
__decorate([
    (0, common_1.Get)('creation-settings'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Configuración del alta de órdenes de venta',
        description: 'Visibilidad, obligatoriedad y valores por defecto. Sin fila guardada responde el comportamiento actual.',
    }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "getCreationSettings", null);
__decorate([
    (0, common_1.Put)('creation-settings'),
    (0, swagger_1.ApiOperation)({
        summary: 'Actualizar la configuración del alta de órdenes de venta',
        description: 'Requiere sales_orders:Update. Cliente y razón social permanecen visibles y obligatorios.',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.UpdateSalesOrderCreationSettingsDto, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "updateCreationSettings", null);
__decorate([
    (0, common_1.Put)('creation-settings/stock-policy'),
    (0, swagger_1.ApiOperation)({
        summary: 'Órdenes sin stock',
        description: 'Encendido: el alta deja agregar productos sin existencia; la orden queda Creada y se surte sola al llegar inventario.',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [update_sales_order_stock_policy_dto_1.UpdateSalesOrderStockPolicyDto, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "updateStockPolicy", null);
__decorate([
    (0, common_1.Put)('creation-settings/rules'),
    (0, swagger_1.ApiOperation)({
        summary: 'Reglas de órdenes de venta de la organización',
        description: 'Solo cambia las reglas que vienen en el cuerpo. Sin reglas guardadas, todo queda como siempre.',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "updateRules", null);
__decorate([
    (0, common_1.Put)('creation-settings/manual-caja'),
    (0, swagger_1.ApiOperation)({
        summary: 'Órdenes manuales a caja, por razón social',
        description: 'Apagado: las manuales no salen en Contabilidad · punto de venta ni se ofrece «Enviar a caja».',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [update_manual_caja_settings_dto_1.UpdateManualCajaSettingsDto, Object]),
    __metadata("design:returntype", void 0)
], SalesOrderController.prototype, "updateManualCajaSettings", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Create a new sales order',
        description: 'POS descuenta inventario al crear. Una orden manual sin selección/armado también aparta lotes FIFO en la misma transacción y queda Creada.',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.CreateSalesOrderDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('special-orders/pending'),
    (0, swagger_1.ApiOperation)({ summary: 'Sobre pedido: OV pendientes de comprar (aviso de Compras)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "pendingSpecialOrderSales", null);
__decorate([
    (0, common_1.Post)(':id/special-order-purchased'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.specialOrder),
    (0, swagger_1.ApiOperation)({ summary: 'Sobre pedido: Compras ya compró la mercancía' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "markSpecialOrderPurchased", null);
__decorate([
    (0, common_1.Post)(':id/clone'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Clonar una orden manual',
        description: 'Crea una venta nueva con los mismos datos. Solo cambian los conceptos y precios indicados en `lines`.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.CloneSalesOrderDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "clone", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, swagger_1.ApiOperation)({ summary: 'Replace/edit a sales order while it is Creada' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.CreateSalesOrderDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "replace", null);
__decorate([
    (0, common_1.Post)(':id/line-items'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Agregar una línea a la orden de venta',
        description: 'Solo Creada o En Selección, si el picking de Mesa de Control no empezó. No usar PUT para una sola línea.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.CreateSalesOrderLineItemDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "addLineItem", null);
__decorate([
    (0, common_1.Post)(':id/changes'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Modificar la orden en una sola operación',
        description: 'Productos agregados, cambiados y quitados, entrega y notas. Si está en Mesa de Control, solo toca los renglones que cambiaron y avisa en vivo. Con notify_group manda el resumen al grupo de WhatsApp.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.ApplySalesOrderChangesDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "applyChanges", null);
__decorate([
    (0, common_1.Patch)(':orderId/line-items/:lineItemId'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, swagger_1.ApiOperation)({
        summary: 'Editar una línea de la orden de venta',
        description: 'Cantidad, precio, IVA e IEPS. Recalcula totales. Solo Creada o En Selección.',
    }),
    __param(0, (0, common_1.Param)('orderId')),
    __param(1, (0, common_1.Param)('lineItemId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, dto_1.UpdateSalesOrderLineItemDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "updateLineItem", null);
__decorate([
    (0, common_1.Delete)(':orderId/line-items/:lineItemId'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Eliminar una línea de la orden de venta',
        description: 'Recalcula totales. La orden debe quedar con al menos un producto.',
    }),
    __param(0, (0, common_1.Param)('orderId')),
    __param(1, (0, common_1.Param)('lineItemId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "removeLineItem", null);
__decorate([
    (0, common_1.Patch)(':id/notes'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.notes),
    (0, swagger_1.ApiOperation)({
        summary: 'Actualizar notas de la orden',
        description: 'Permite editar solo el campo notes sin reemplazar líneas. Disponible en cualquier estado excepto Cancelada.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.UpdateSalesOrderNotesDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "updateNotes", null);
__decorate([
    (0, common_1.Patch)(':id/for-shipping'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.shipping),
    (0, swagger_1.ApiOperation)({
        summary: 'Marcar o quitar la orden como para envío',
        description: 'Solo cambia la bandera for_shipping. No crea ni asigna un envío. Disponible en cualquier estado excepto Cancelada.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.UpdateSalesOrderForShippingDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "updateForShipping", null);
__decorate([
    (0, common_1.Patch)(':id/seller'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, swagger_1.ApiOperation)({
        summary: 'Cambiar vendedor de la orden',
        description: 'Actualiza seller_user_id. Debe ser un usuario no-POS (quien usa código de vendedor).',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.UpdateSalesOrderSellerDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "updateSeller", null);
__decorate([
    (0, common_1.Patch)(':id/assigned-seller'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sell),
    (0, swagger_1.ApiOperation)({
        summary: 'Cambiar comisionado de la orden',
        description: 'Actualiza assigned_seller_user_id (quien cobra comisión). Independiente del vendedor que vendió.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.UpdateSalesOrderAssignedSellerDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "updateAssignedSeller", null);
__decorate([
    (0, common_1.Get)(':id/payments'),
    (0, swagger_1.ApiOperation)({ summary: 'Listar pagos de la orden de venta' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getPayments", null);
__decorate([
    (0, common_1.Get)(':id/payments/quote'),
    (0, swagger_1.ApiOperation)({ summary: 'Saldo al tipo de cambio del día del pago (`date`, hoy por defecto)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('date')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getPaymentQuote", null);
__decorate([
    (0, common_1.Post)(':id/payments'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.registerPayment),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Registrar pago en la orden de venta',
        description: 'Pago parcial o total. Métodos: cash, card, transfer, mixed. Si el saldo llega a 0 → payment_status = Pagado.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.CreateSalesOrderPaymentDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "createPayment", null);
__decorate([
    (0, common_1.Delete)(':id/payments/:paymentId'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.deletePayment),
    (0, swagger_1.ApiOperation)({ summary: 'Eliminar un pago manual de la orden' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "deletePayment", null);
__decorate([
    (0, common_1.Get)(':id/payments/:paymentId/documents'),
    (0, swagger_1.ApiOperation)({ summary: 'Listar comprobantes de un pago' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getPaymentDocuments", null);
__decorate([
    (0, common_1.Post)(':id/payments/:paymentId/documents'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.registerPayment),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Subir comprobante de pago (PDF/imagen)' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file')),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.UploadedFile)()),
    __param(3, (0, common_1.Body)('notes')),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "uploadPaymentDocument", null);
__decorate([
    (0, common_1.Delete)(':id/payments/:paymentId/documents/:documentId'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.deletePayment),
    (0, swagger_1.ApiOperation)({ summary: 'Eliminar comprobante de un pago' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Param)('documentId')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "deletePaymentDocument", null);
__decorate([
    (0, common_1.Post)(':id/invoices/:invoiceId/files'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Agregar XML o PDF a una factura registrada a mano' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileFieldsInterceptor)([
        { name: 'xml', maxCount: 1 },
        { name: 'pdf', maxCount: 1 },
    ], { limits: { fileSize: 8 * 1024 * 1024 } })),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.UploadedFiles)()),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "attachManualInvoiceFiles", null);
__decorate([
    (0, common_1.Delete)(':id/invoices/:invoiceId/manual'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar una factura registrada a mano. No cancela el CFDI en el SAT.' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "unlinkManualInvoice", null);
__decorate([
    (0, common_1.Post)(':id/invoices/register'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiConsumes)('multipart/form-data', 'application/json'),
    (0, swagger_1.ApiOperation)({ summary: 'Registrar un CFDI ya emitido (XML, PDF o UUID)' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileFieldsInterceptor)([
        { name: 'xml', maxCount: 1 },
        { name: 'pdf', maxCount: 1 },
    ], { limits: { fileSize: 8 * 1024 * 1024 } })),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.UploadedFiles)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "registerExistingInvoice", null);
__decorate([
    (0, common_1.Get)(':id/invoices'),
    (0, swagger_1.ApiOperation)({ summary: 'Listar facturas electrónicas de la orden de venta' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getInvoices", null);
__decorate([
    (0, common_1.Get)(':id/invoices/payment-complement'),
    (0, swagger_1.ApiOperation)({ summary: 'Ver si la orden pagada puede timbrar el CEP' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getPaymentComplement", null);
__decorate([
    (0, common_1.Post)(':id/invoices/payment-complement'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Timbrar el comprobante electrónico de pago de la orden',
        description: 'CFDI tipo P con complemento de recepción de pagos 2.0, vía Finkok. Solo si la venta está pagada y la factura de ingreso es PPD. Body.environment elige demo o production; si se omite, usa el ambiente de la factura ligada.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, stamp_payment_complement_dto_1.StampPaymentComplementDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "stampPaymentComplement", null);
__decorate([
    (0, common_1.Post)(':id/invoices/stamp'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Timbrar factura de la orden de venta',
        description: 'Timbrado vía Finkok Sign_Stamp. Requiere XML CFDI 4.0 en el body hasta implementar generador automático.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, stamp_sales_order_invoice_dto_1.StampSalesOrderInvoiceDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "stampInvoice", null);
__decorate([
    (0, common_1.Post)(':id/invoices/stamp-advance'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stampAdvance),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({ summary: 'Timbrar CFDI de anticipo de la orden' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, stamp_advance_invoice_dto_1.StampAdvanceInvoiceDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "stampAdvance", null);
__decorate([
    (0, common_1.Post)(':id/invoices/apply-advance'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stampAdvance),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Facturar la mercancía y aplicar el anticipo con nota de crédito',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, apply_advance_invoice_dto_1.ApplyAdvanceInvoiceDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "applyAdvance", null);
__decorate([
    (0, common_1.Post)(':id/invoices/:invoiceId/credit-note'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Timbrar nota de crédito sobre una factura de la orden',
        description: 'CFDI de egreso relacionado con TipoRelacion 01 al UUID de la factura de ingreso. Puede ser parcial (diferencia) o por el total. Si la orden está cancelada, esta nota sí se puede timbrar.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, stamp_sales_order_credit_note_dto_1.StampSalesOrderCreditNoteDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "stampCreditNote", null);
__decorate([
    (0, common_1.Post)(':id/invoices/:invoiceId/cancel'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.cancelInvoice),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Cancelar factura electrónica de la orden' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, cancel_electronic_invoice_dto_1.CancelElectronicInvoiceDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "cancelInvoice", null);
__decorate([
    (0, common_1.Post)(':id/invoices/:invoiceId/sync-sat'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.syncInvoice),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Sincronizar estatus SAT de una factura de la orden' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "syncInvoiceSat", null);
__decorate([
    (0, common_1.Get)(':id/invoices/:invoiceId/pdf'),
    (0, swagger_1.ApiOperation)({ summary: 'Obtener URL firmada del PDF CFDI de la factura' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Query)('regenerate')),
    __param(3, (0, common_1.Query)('preview')),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getInvoicePdf", null);
__decorate([
    (0, common_1.Get)(':id/invoices/:invoiceId/xml'),
    (0, swagger_1.ApiOperation)({ summary: 'Descargar XML CFDI de la factura' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getInvoiceXml", null);
__decorate([
    (0, common_1.Get)(':id/invoices/:invoiceId/email-compose'),
    (0, swagger_1.ApiOperation)({ summary: 'Preparar envío por correo de una factura de la orden' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getInvoiceEmailCompose", null);
__decorate([
    (0, common_1.Post)(':id/invoices/:invoiceId/send-email'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sendInvoice),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Enviar factura por correo (PDF y XML)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, dto_1.SendSalesOrderInvoiceEmailDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "sendInvoiceEmail", null);
__decorate([
    (0, common_1.Get)(':id/invoices/:invoiceId/whatsapp-compose'),
    (0, swagger_1.ApiOperation)({ summary: 'Preparar envío por WhatsApp de una factura de la orden' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getInvoiceWhatsappCompose", null);
__decorate([
    (0, common_1.Post)(':id/invoices/:invoiceId/send-whatsapp'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.sendInvoice),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Enviar factura por WhatsApp (PDF y XML) a un teléfono o grupo' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, dto_1.SendSalesOrderInvoiceWhatsappDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "sendInvoiceWhatsapp", null);
__decorate([
    (0, common_1.Get)(':id/invoice-emails'),
    (0, swagger_1.ApiOperation)({ summary: 'Historial de correos de facturas de la orden' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "listInvoiceEmails", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'List sales orders with filters and pagination' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.QuerySalesOrderDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('export/excel/headers'),
    (0, swagger_1.ApiOperation)({ summary: 'Descargar Excel de cabeceras de órdenes de venta' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.QuerySalesOrderHeaderExportDto, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "exportHeadersExcel", null);
__decorate([
    (0, common_1.Get)('export/excel/details'),
    (0, swagger_1.ApiOperation)({
        summary: 'Descargar Excel detalle de líneas de venta',
        description: 'Requiere created_from y created_to (rango de fechas obligatorio).',
    }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.QuerySalesOrderDetailExportDto, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "exportDetailsExcel", null);
__decorate([
    (0, common_1.Get)('products-summary'),
    (0, swagger_1.ApiOperation)({
        summary: 'Inventario de la sucursal para el tab Productos al crear OV',
        description: 'Agrega stock de todos los almacenes de la sucursal. No enviar warehouse_id. Con search, SKU exacto primero y el resto por relevancia.',
    }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.QuerySalesOrderProductsSummaryDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getProductsSummary", null);
__decorate([
    (0, common_1.Get)('invoice-email-template'),
    (0, swagger_1.ApiOperation)({ summary: 'Obtener plantilla de correo de facturas' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getInvoiceEmailTemplate", null);
__decorate([
    (0, common_1.Patch)('invoice-email-template'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.invoiceTemplate),
    (0, swagger_1.ApiOperation)({ summary: 'Actualizar plantilla de correo de facturas' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.UpdateInvoiceEmailTemplateDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "updateInvoiceEmailTemplate", null);
__decorate([
    (0, common_1.Get)('warehouse/:warehouseId/products-summary'),
    (0, swagger_1.ApiOperation)({ summary: 'Get summarized inventory products for a warehouse' }),
    __param(0, (0, common_1.Param)('warehouseId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getWarehouseProductsSummary", null);
__decorate([
    (0, common_1.Post)(':id/regenerate-documento-original'),
    (0, swagger_1.ApiOperation)({ summary: 'Regenerate DOCUMENTO_ORIGINAL PDF with selected language' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.RegenerateDocumentDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "regenerateDocumentoOriginal", null);
__decorate([
    (0, common_1.Get)(':id/ticket-recibo'),
    (0, swagger_1.ApiOperation)({
        summary: 'Obtener ticket existente para reimpresión',
        description: 'Devuelve el TICKET / RECIBO ya guardado. No genera ni reemplaza documentos (404 si no existe).',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "getTicketRecibo", null);
__decorate([
    (0, common_1.Post)(':id/reprint-ticket-recibo'),
    (0, swagger_1.ApiOperation)({
        summary: 'Reimprimir ticket existente (sin regenerar)',
        description: 'Lee el documento TICKET / RECIBO guardado y devuelve bytes para impresora. No modifica documentos.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "reprintTicketRecibo", null);
__decorate([
    (0, common_1.Post)(':id/regenerate-ticket-recibo'),
    (0, swagger_1.ApiOperation)({
        summary: '[TEMPORAL] Regenerar TICKET / RECIBO ESC/POS (Bixolon)',
        description: 'Elimina el ticket anterior y crea uno nuevo. Usar solo cuando haga falta actualizar formato o corregir datos. Para reimprimir el guardado usar reprint-ticket-recibo.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "regenerateTicketRecibo", null);
__decorate([
    (0, common_1.Get)(':id/ticket-recibo/pdf'),
    (0, swagger_1.ApiOperation)({
        summary: 'PDF del ticket térmico',
        description: 'PDF de 80 mm con el texto del ticket. Si todavía no hay ticket, lo genera y luego arma el PDF.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "downloadTicketReciboPdf", null);
__decorate([
    (0, common_1.Get)(':id/ticket-recibo/raw'),
    (0, swagger_1.ApiOperation)({
        summary: 'Descargar bytes ESC/POS del ticket (binario)',
        description: 'application/octet-stream listo para enviar RAW a Bixolon. Alternativa a escpos_base64/escpos_hex en JSON.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "downloadTicketReciboRaw", null);
__decorate([
    (0, common_1.Get)('backorders/waiting'),
    (0, swagger_1.ApiOperation)({ summary: 'Órdenes por faltante que esperan inventario' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "waitingBackorders", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({
        summary: 'Get a single sales order with line items, documents and POS collection',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, dto_1.QuerySalesOrderDto]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id/delivery-date'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.delivery),
    (0, swagger_1.ApiOperation)({
        summary: 'Poner la fecha de entrega',
        description: 'Ventas define la fecha y, si quiere, la hora. Body { expected_delivery_date: AAAA-MM-DD, expected_delivery_time?: HH:mm | null }.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "setDeliveryDate", null);
__decorate([
    (0, common_1.Post)(':id/redelivery/cancel'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.delivery),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Cancelar la entrega pendiente',
        description: 'El cliente ya no la quiere: libera lo apartado y la orden cierra con lo entregado.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "cancelRedelivery", null);
__decorate([
    (0, common_1.Post)(':id/delivery-drops/apply'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.delivery),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Bajar del total lo que el cliente ya no quiso',
        description: 'Solo cuando la factura que lo impedía ya no está vigente.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "applyDeliveryDrops", null);
__decorate([
    (0, common_1.Post)(':id/hold-stock'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.operate),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Reservar ahora (OV en Creada)',
        description: 'Aparta lo que haya (FIFO); si alcanza todo pasa a Reservada y entra a Mesa de Control.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "holdStock", null);
__decorate([
    (0, common_1.Post)(':id/fulfill'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.operate),
    (0, swagger_1.ApiOperation)({ summary: 'Fulfill (surtir) a sales order — runs FIFO batch allocation' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.FulfillSalesOrderDto, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "fulfill", null);
__decorate([
    (0, common_1.Post)(':id/cancel'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.cancel),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Cancelar orden de venta',
        description: 'Pasa a Cancelada y libera lotes asignados. Bloqueado si hay factura CFDI vigente.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "cancelPost", null);
__decorate([
    (0, common_1.Post)(':id/control-desk'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.operate),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Enviar o sacar la orden de la cola de Mesa de Control',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "setControlDesk", null);
__decorate([
    (0, common_1.Post)(':id/send-to-collection'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.collection),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Enviar a cobranza del corte abierto la orden que vino de una cotización',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "sendToCollection", null);
__decorate([
    (0, common_1.Post)(':id/withdraw-from-collection'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.collection),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Quitar de cobranza una orden de cotización que aún no se cobra',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "withdrawFromCollection", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.cancel),
    (0, swagger_1.ApiOperation)({
        summary: 'Cancelar orden de venta (alias de POST :id/cancel)',
        description: 'Pasa a Cancelada y libera lotes asignados. Bloqueado si hay factura CFDI vigente.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SalesOrderController.prototype, "cancel", null);
exports.SalesOrderController = SalesOrderController = __decorate([
    (0, swagger_1.ApiTags)('Sales Orders'),
    (0, common_1.Controller)('tenant/sales-orders'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, tenant_module_validation_guard_1.TenantModuleValidationGuard, jwt_permission_guard_1.JwtPermissionGuard),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.read),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [sales_order_service_1.SalesOrderService,
        sales_order_documents_service_1.SalesOrderDocumentsService,
        sales_order_pos_receipt_service_1.SalesOrderPosReceiptService,
        inventory_service_1.InventoryService,
        sales_order_products_picker_service_1.SalesOrderProductsPickerService,
        sales_order_export_service_1.SalesOrderExportService,
        sales_order_invoicing_service_1.SalesOrderInvoicingService,
        sales_order_invoice_email_service_1.SalesOrderInvoiceEmailService,
        shippings_service_1.ShippingsService,
        sales_order_creation_settings_service_1.SalesOrderCreationSettingsService,
        sales_order_stock_wait_service_1.SalesOrderStockWaitService,
        sales_order_redelivery_service_1.SalesOrderRedeliveryService,
        sales_order_change_notice_service_1.SalesOrderChangeNoticeService,
        sales_order_confirmation_service_1.SalesOrderConfirmationService,
        product_movement_history_service_1.ProductMovementHistoryService,
        typeorm_1.DataSource,
        customer_options_service_1.CustomerOptionsService,
        pos_cancellations_service_1.PosCancellationsService])
], SalesOrderController);
//# sourceMappingURL=sales-order.controller.js.map