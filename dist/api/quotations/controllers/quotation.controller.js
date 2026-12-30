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
exports.QuotationController = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const advances_pos_only_util_1 = require("../../billing/utils/advances-pos-only.util");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const jwt_permission_util_1 = require("../../rbac/utils/jwt-permission.util");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const jwt_permission_guard_1 = require("../../rbac/guards/jwt-permission.guard");
const sales_order_permissions_1 = require("../../sales-orders/constants/sales-order-permissions");
const tenant_module_validation_guard_1 = require("../../auth/tenant-module-validation.guard");
const sales_order_products_picker_service_1 = require("../../sales-orders/services/sales-order-products-picker.service");
const quotation_service_1 = require("../services/quotation.service");
const quotation_documents_service_1 = require("../services/quotation-documents.service");
const quotation_email_service_1 = require("../services/quotation-email.service");
const quotation_advance_invoice_service_1 = require("../services/quotation-advance-invoice.service");
const regenerate_document_dto_1 = require("../../../common/dto/regenerate-document.dto");
const dto_1 = require("../dto");
const stamp_advance_invoice_dto_1 = require("../../electronic-invoicing/dto/stamp-advance-invoice.dto");
const pos_cancellations_service_1 = require("../../pos-cancellations/pos-cancellations.service");
const cancel_electronic_invoice_dto_1 = require("../../electronic-invoicing/dto/cancel-electronic-invoice.dto");
const request_user_util_1 = require("../../../common/utils/request-user.util");
const pos_price_discount_util_1 = require("../../pos-shifts/utils/pos-price-discount.util");
const quotation_seller_scope_util_1 = require("../utils/quotation-seller-scope.util");
let QuotationController = class QuotationController {
    quotationService;
    documentsService;
    emailService;
    productsPicker;
    advanceInvoices;
    dataSource;
    cancellations;
    constructor(quotationService, documentsService, emailService, productsPicker, advanceInvoices, dataSource, cancellations) {
        this.quotationService = quotationService;
        this.documentsService = documentsService;
        this.emailService = emailService;
        this.productsPicker = productsPicker;
        this.advanceInvoices = advanceInvoices;
        this.dataSource = dataSource;
        this.cancellations = cancellations;
    }
    create(dto, req) {
        if (dto.quotation_type === 'POS') {
            (0, pos_price_discount_util_1.assertPosPriceDiscountAllowed)(req.user, dto.line_items);
        }
        return this.quotationService.create(dto, req.user.tenant_id, req.user.id);
    }
    replace(id, dto, req) {
        return this.quotationService.replace(id, dto, req.user.tenant_id, req.user.id, this.sellerAccess(req));
    }
    updateNotes(id, dto, req) {
        return this.quotationService.updateNotes(id, dto, req.user.tenant_id, req.user.id, this.sellerAccess(req));
    }
    async addLineItem(id, dto, req) {
        await this.quotationService.addLineItem(id, dto, req.user.tenant_id, req.user.id, this.sellerAccess(req));
        return this.findOne(id, req);
    }
    async updateLineItem(id, lineItemId, dto, req) {
        await this.quotationService.updateLineItem(id, lineItemId, dto, req.user.tenant_id, req.user.id, this.sellerAccess(req));
        return this.findOne(id, req);
    }
    async removeLineItem(id, lineItemId, req) {
        await this.quotationService.removeLineItem(id, lineItemId, req.user.tenant_id, req.user.id, this.sellerAccess(req));
        return this.findOne(id, req);
    }
    findAll(query, req) {
        const access = this.sellerAccess(req);
        return this.quotationService.findAll(req.user.tenant_id, access.userId, access.canViewAll, access.canViewAllBranches, query);
    }
    getProductsSummary(query, req) {
        return this.productsPicker.getSummary(req.user.tenant_id, query, { includeOutOfStock: true });
    }
    listSellers(req) {
        return this.quotationService.listSellers(req.user.tenant_id, this.sellerAccess(req).canViewAll);
    }
    async findOne(id, req) {
        const sellerAccess = this.sellerAccess(req);
        const access = {
            ...sellerAccess,
            canViewAll: sellerAccess.canViewAll || (0, jwt_permission_util_1.userHasJwtPermission)(req.user, 'PosShift', 'Read'),
        };
        const detail = await this.quotationService.findOneDetail(id, req.user.tenant_id, access);
        const documents = await this.documentsService.getDocuments(id);
        const emails = await this.emailService.list(id, req.user.tenant_id, access);
        const lineItems = (detail.line_items ?? []).map((lineItem) => ({
            ...lineItem,
            uom_name: lineItem.product_uom?.uom?.name ?? null,
            base_uom_name: lineItem.base_uom?.name ?? null,
        }));
        return {
            data: {
                header: detail.header,
                line_items: lineItems,
                documents,
                emails,
                discount_summary: detail.discount_summary,
                applied_line_discounts: detail.applied_line_discounts,
                applied_global_discount: detail.applied_global_discount,
            },
        };
    }
    async requestAdvance(id, dto, req) {
        await (0, advances_pos_only_util_1.assertAdvanceActionOutsidePos)(this.dataSource, 'quotation', id, req.user.tenant_id);
        return this.quotationService.startAdvance(id, dto, req.user.tenant_id, (0, request_user_util_1.resolveRequestUserId)(req.user), this.sellerAccess(req));
    }
    async closeAdvance(id, dto, req) {
        if (!dto.from_pos) {
            await (0, advances_pos_only_util_1.assertAdvanceActionOutsidePos)(this.dataSource, 'quotation', id, req.user.tenant_id);
        }
        return this.quotationService.completeReturn(id, dto, req.user.tenant_id, (0, request_user_util_1.resolveRequestUserId)(req.user), this.sellerAccess(req));
    }
    async convert(id, dto, req) {
        await this.quotationService.assertNoAdvanceOutsidePos(id, req.user.tenant_id);
        return this.quotationService.convert(id, dto ?? {}, req.user.tenant_id, (0, request_user_util_1.resolveRequestUserId)(req.user), this.sellerAccess(req));
    }
    collectionPreview(id, req) {
        return this.advanceInvoices.collectionPreview(id, req.user.tenant_id);
    }
    listInvoices(id, req) {
        return this.advanceInvoices.list(id, req.user.tenant_id);
    }
    async stampAdvance(id, dto, req) {
        await (0, advances_pos_only_util_1.assertAdvanceActionOutsidePos)(this.dataSource, 'quotation', id, req.user.tenant_id);
        return this.advanceInvoices.stamp(id, req.user.tenant_id, req.user.id, dto);
    }
    getAdvancePdf(id, invoiceId, regenerate, preview, req) {
        return this.advanceInvoices.getPdf(id, invoiceId, req.user.tenant_id, regenerate === 'true' || regenerate === '1', preview === 'true' || preview === '1');
    }
    async getAdvanceXml(id, invoiceId, req, res) {
        const { xml, fileName } = await this.advanceInvoices.getXml(id, invoiceId, req.user.tenant_id);
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.send(xml);
    }
    async cancelAdvance(id, invoiceId, dto, req) {
        await (0, advances_pos_only_util_1.assertAdvanceActionOutsidePos)(this.dataSource, 'quotation', id, req.user.tenant_id);
        return this.advanceInvoices.cancel(id, invoiceId, req.user.tenant_id, req.user.id, dto);
    }
    regenerateDocumentoOriginal(id, dto, req) {
        return this.quotationService.regenerateDocumentoOriginal(id, req.user.tenant_id, req.user.id, dto.language, dto.keep_previous === true, this.sellerAccess(req));
    }
    sendEmail(id, dto, req) {
        return this.emailService.send(id, dto ?? {}, req.user.tenant_id, req.user.id, this.sellerAccess(req));
    }
    async cancelWholeAdvance(id, body, req) {
        await (0, advances_pos_only_util_1.assertAdvanceActionOutsidePos)(this.dataSource, 'quotation', id, req.user.tenant_id);
        await this.cancellations.assertCanCancel(req.user);
        const motivo = body?.motivo === '02' ? '02' : '03';
        const quotation = await this.quotationService.cancelAdvance(id, req.user.tenant_id, (0, request_user_util_1.resolveRequestUserId)(req.user), motivo, this.sellerAccess(req));
        await this.cancellations.recordCancelled(req.user, { quotation_id: id });
        return quotation;
    }
    async cancel(id, req) {
        await this.quotationService.assertNoAdvanceOutsidePos(id, req.user.tenant_id);
        return this.quotationService.cancel(id, req.user.tenant_id, req.user.id, this.sellerAccess(req));
    }
    async remove(id, req) {
        await this.quotationService.assertNoAdvanceOutsidePos(id, req.user.tenant_id);
        return this.quotationService.cancel(id, req.user.tenant_id, req.user.id, this.sellerAccess(req));
    }
    sellerAccess(req) {
        return {
            userId: (0, request_user_util_1.resolveRequestUserId)(req.user),
            canViewAll: (0, quotation_seller_scope_util_1.userCanViewAllQuotations)(req.user),
            canViewAllBranches: (0, quotation_seller_scope_util_1.userCanViewAllQuotationBranches)(req.user),
        };
    }
};
exports.QuotationController = QuotationController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Crear cotización',
        description: 'Misma captura que OV (POS o MANUAL). No descuenta inventario ni genera factura. Persiste unit_price del payload.',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.CreateQuotationDto, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "create", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Reemplazar cotización mientras está Creada' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.CreateQuotationDto, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "replace", null);
__decorate([
    (0, common_1.Patch)(':id/notes'),
    (0, swagger_1.ApiOperation)({
        summary: 'Actualizar observaciones de la cotización',
        description: 'Se pinta en el PDF DOCUMENTO_ORIGINAL. Regenera el PDF. Bloqueado si Cancelada.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.UpdateQuotationNotesDto, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "updateNotes", null);
__decorate([
    (0, common_1.Post)(':id/line-items'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Agregar una línea a la cotización',
        description: 'Solo Creada. No usar PUT para una sola línea. Recalcula totales y regenera el PDF.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.CreateQuotationLineItemDto, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "addLineItem", null);
__decorate([
    (0, common_1.Patch)(':id/line-items/:lineItemId'),
    (0, swagger_1.ApiOperation)({
        summary: 'Editar una línea de la cotización',
        description: 'Cantidad, precio, IVA e IEPS. Recalcula totales. Solo Creada.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('lineItemId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, dto_1.UpdateQuotationLineItemDto, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "updateLineItem", null);
__decorate([
    (0, common_1.Delete)(':id/line-items/:lineItemId'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Eliminar una línea de la cotización',
        description: 'Recalcula totales. Debe quedar al menos un producto.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('lineItemId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "removeLineItem", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Listar cotizaciones',
        description: 'Sin ViewAll: solo las suyas (vendedor o comisionado). Sin ViewAllBranches: solo sucursales asignadas.',
    }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.QueryQuotationDto, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('products-summary'),
    (0, swagger_1.ApiOperation)({
        summary: 'Inventario de sucursal para el tab Productos (alta manual)',
    }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.QueryQuotationProductsSummaryDto, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "getProductsSummary", null);
__decorate([
    (0, common_1.Get)('sellers'),
    (0, swagger_1.ApiOperation)({
        summary: 'Catálogo de vendedores para el filtro (requiere Quotation:ViewAll)',
    }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "listSellers", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Detalle de cotización con líneas, descuentos y PDF' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "findOne", null);
__decorate([
    (0, common_1.Post)(':id/request-advance'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Pedir anticipo de una cotización y mandarlo a la caja de su sucursal',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.StartAdvanceQuotationDto, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "requestAdvance", null);
__decorate([
    (0, common_1.Post)(':id/close-advance'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.QUOTATION_CONVERT_ACCESS),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Generar la venta de un anticipo ya cobrado',
        description: 'Sustituye las líneas por la mercancía, crea la orden y timbra la factura con el anticipo en descuento, UUID Rel y nota de crédito.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.CloseAdvanceQuotationDto, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "closeAdvance", null);
__decorate([
    (0, common_1.Post)(':id/convert'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.QUOTATION_CONVERT_ACCESS),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Convertir cotización a orden de venta',
        description: 'Crea una OV con los mismos unit_price, impuestos y descuentos. send_to_pos_caja envía a caja POS de la sucursal de la cotización.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.ConvertQuotationDto, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "convert", null);
__decorate([
    (0, common_1.Get)(':id/collection-preview'),
    (0, swagger_1.ApiOperation)({
        summary: 'Corte abierto de la sucursal para cobrar al convertir',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "collectionPreview", null);
__decorate([
    (0, common_1.Get)(':id/invoices'),
    (0, swagger_1.ApiOperation)({ summary: 'Facturas de anticipo de la cotización' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "listInvoices", null);
__decorate([
    (0, common_1.Post)(':id/invoices/stamp-advance'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.QUOTATION_CONVERT_ACCESS, ...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({ summary: 'Timbrar CFDI de anticipo de la cotización' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, stamp_advance_invoice_dto_1.StampAdvanceInvoiceDto, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "stampAdvance", null);
__decorate([
    (0, common_1.Get)(':id/invoices/:invoiceId/pdf'),
    (0, swagger_1.ApiOperation)({ summary: 'PDF de la factura de anticipo de la cotización' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Query)('regenerate')),
    __param(3, (0, common_1.Query)('preview')),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "getAdvancePdf", null);
__decorate([
    (0, common_1.Get)(':id/invoices/:invoiceId/xml'),
    (0, swagger_1.ApiOperation)({ summary: 'XML de la factura de anticipo de la cotización' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "getAdvanceXml", null);
__decorate([
    (0, common_1.Post)(':id/invoices/:invoiceId/cancel'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.cancelInvoice),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Cancelar CFDI de anticipo de la cotización' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, cancel_electronic_invoice_dto_1.CancelElectronicInvoiceDto, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "cancelAdvance", null);
__decorate([
    (0, common_1.Post)(':id/regenerate-documento-original'),
    (0, swagger_1.ApiOperation)({ summary: 'Regenerar PDF DOCUMENTO_ORIGINAL' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, regenerate_document_dto_1.RegenerateDocumentDto, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "regenerateDocumentoOriginal", null);
__decorate([
    (0, common_1.Post)(':id/send-email'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Enviar cotización por correo',
        description: 'Genera el PDF y lo envía como adjunto usando la configuración de correo activa. Guarda el envío en el historial.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.SendQuotationEmailDto, Object]),
    __metadata("design:returntype", void 0)
], QuotationController.prototype, "sendEmail", null);
__decorate([
    (0, common_1.Post)(':id/cancel-advance'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.QUOTATION_CONVERT_ACCESS),
    (0, swagger_1.ApiOperation)({
        summary: 'Cancelar un anticipo completo',
        description: 'Cancela nota de crédito, factura de mercancía y factura del anticipo, anula el cobro del corte, cancela la venta ligada (libera existencia) y la cotización.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "cancelWholeAdvance", null);
__decorate([
    (0, common_1.Post)(':id/cancel'),
    (0, swagger_1.ApiOperation)({ summary: 'Cancelar cotización (solo Creada)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "cancel", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Alias de cancelar' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], QuotationController.prototype, "remove", null);
exports.QuotationController = QuotationController = __decorate([
    (0, swagger_1.ApiTags)('Quotations'),
    (0, common_1.Controller)('tenant/quotations'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, tenant_module_validation_guard_1.TenantModuleValidationGuard, jwt_permission_guard_1.JwtPermissionGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [quotation_service_1.QuotationService,
        quotation_documents_service_1.QuotationDocumentsService,
        quotation_email_service_1.QuotationEmailService,
        sales_order_products_picker_service_1.SalesOrderProductsPickerService,
        quotation_advance_invoice_service_1.QuotationAdvanceInvoiceService,
        typeorm_1.DataSource,
        pos_cancellations_service_1.PosCancellationsService])
], QuotationController);
//# sourceMappingURL=quotation.controller.js.map