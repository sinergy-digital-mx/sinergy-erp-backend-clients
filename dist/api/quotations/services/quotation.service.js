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
var QuotationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuotationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const uuid_1 = require("uuid");
const quotation_entity_1 = require("../../../entities/quotations/quotation.entity");
const quotation_detail_entity_1 = require("../../../entities/quotations/quotation-detail.entity");
const product_item_kind_enum_1 = require("../../../entities/products/product-item-kind.enum");
const sales_order_sale_scope_enum_1 = require("../../../entities/sales-orders/sales-order-sale-scope.enum");
const sales_order_pos_stage_enum_1 = require("../../../entities/sales-orders/sales-order-pos-stage.enum");
const user_entity_1 = require("../../../entities/users/user.entity");
const user_billing_branch_entity_1 = require("../../../entities/users/user-billing-branch.entity");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const billing_branch_entity_1 = require("../../../entities/billing/billing-branch.entity");
const warehouse_entity_1 = require("../../../entities/warehouse/warehouse.entity");
const unit_amount_util_1 = require("../../../common/utils/unit-amount.util");
const resolve_product_uom_util_1 = require("../../products/utils/resolve-product-uom.util");
const fiscal_tax_policy_util_1 = require("../../billing/utils/fiscal-tax-policy.util");
const company_folio_util_1 = require("../../billing/utils/company-folio.util");
const quotation_folio_service_1 = require("./quotation-folio.service");
const realtime_gateway_1 = require("../../realtime/realtime.gateway");
const quotation_pdf_service_1 = require("./quotation-pdf.service");
const quotation_documents_service_1 = require("./quotation-documents.service");
const quotation_advance_invoice_service_1 = require("./quotation-advance-invoice.service");
const fiscal_configuration_entity_1 = require("../../../entities/billing/fiscal-configuration.entity");
const pos_shifts_service_1 = require("../../pos-shifts/pos-shifts.service");
const quotation_convert_util_1 = require("../utils/quotation-convert.util");
const product_discount_service_1 = require("../../products/product-discount.service");
const global_discount_service_1 = require("../../global-discounts/global-discount.service");
const product_discount_util_1 = require("../../products/utils/product-discount.util");
const global_discount_util_1 = require("../../global-discounts/utils/global-discount.util");
const quotation_discount_mapper_1 = require("../mappers/quotation-discount.mapper");
const quotation_expiration_util_1 = require("../utils/quotation-expiration.util");
const document_language_enum_1 = require("../../../common/enums/document-language.enum");
const pos_sale_collection_mapper_1 = require("../../pos-shifts/mappers/pos-sale-collection.mapper");
const sales_order_service_1 = require("../../sales-orders/services/sales-order.service");
const sales_order_invoicing_service_1 = require("../../sales-orders/services/sales-order-invoicing.service");
const product_entity_1 = require("../../../entities/products/product.entity");
const product_uom_entity_1 = require("../../../entities/products/product-uom.entity");
const uom_catalog_entity_1 = require("../../../entities/uom-catalog/uom-catalog.entity");
const advance_cfdi_util_1 = require("../../electronic-invoicing/utils/advance-cfdi.util");
const cfdi_regimen_person_util_1 = require("../../electronic-invoicing/utils/cfdi-regimen-person.util");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const quoted_pricing_util_1 = require("../../sales-orders/utils/quoted-pricing.util");
const quotation_seller_scope_util_1 = require("../utils/quotation-seller-scope.util");
const tenant_submodule_util_1 = require("../../rbac/utils/tenant-submodule.util");
const advances_pos_only_util_1 = require("../../billing/utils/advances-pos-only.util");
let QuotationService = class QuotationService {
    static { QuotationService_1 = this; }
    quotationRepo;
    userRepo;
    userBillingBranchRepo;
    customerRepo;
    billingBranchRepo;
    warehouseRepo;
    folioService;
    realtime;
    dataSource;
    posShiftsService;
    productDiscountService;
    globalDiscountService;
    pdfService;
    documentsService;
    salesOrderService;
    orderInvoicing;
    advanceInvoices;
    logger = new common_1.Logger(QuotationService_1.name);
    static DOC_TYPE_DOCUMENTO_ORIGINAL = 1;
    constructor(quotationRepo, userRepo, userBillingBranchRepo, customerRepo, billingBranchRepo, warehouseRepo, folioService, realtime, dataSource, posShiftsService, productDiscountService, globalDiscountService, pdfService, documentsService, salesOrderService, orderInvoicing, advanceInvoices) {
        this.quotationRepo = quotationRepo;
        this.userRepo = userRepo;
        this.userBillingBranchRepo = userBillingBranchRepo;
        this.customerRepo = customerRepo;
        this.billingBranchRepo = billingBranchRepo;
        this.warehouseRepo = warehouseRepo;
        this.folioService = folioService;
        this.realtime = realtime;
        this.dataSource = dataSource;
        this.posShiftsService = posShiftsService;
        this.productDiscountService = productDiscountService;
        this.globalDiscountService = globalDiscountService;
        this.pdfService = pdfService;
        this.documentsService = documentsService;
        this.salesOrderService = salesOrderService;
        this.orderInvoicing = orderInvoicing;
        this.advanceInvoices = advanceInvoices;
    }
    async create(dto, tenantId, userId) {
        const isPos = dto.quotation_type === 'POS';
        if (!isPos && dto.customer_id == null) {
            throw new common_1.BadRequestException('Las cotizaciones manuales requieren customer_id');
        }
        if (isPos && !dto.seller_user_id) {
            throw new common_1.BadRequestException('Las cotizaciones POS requieren seller_user_id');
        }
        const customerId = isPos
            ? dto.customer_id ?? (await this.posShiftsService.resolveWalkInCustomerId(tenantId))
            : dto.customer_id;
        const advanceCase = this.resolveAdvanceCase(dto);
        const location = await this.resolveLocation(tenantId, dto, isPos);
        const sellerUserId = isPos ? dto.seller_user_id : (dto.seller_user_id ?? userId);
        const assignedSellerUserId = await this.resolveAssignedSellerUserId(tenantId, customerId, sellerUserId, dto.assigned_seller_user_id);
        if (isPos) {
            await this.posShiftsService.assertPosWarehouseForTerminal(tenantId, userId, location.warehouseId, location.billingBranchId ?? undefined);
        }
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        let committed = false;
        try {
            const folio = await this.folioService.generateFolio(tenantId, location.fiscalConfigurationId);
            const quotation = qr.manager.create(quotation_entity_1.Quotation, {
                id: (0, uuid_1.v4)(),
                tenant_id: tenantId,
                folio,
                fiscal_configuration_id: location.fiscalConfigurationId,
                billing_branch_id: location.billingBranchId,
                warehouse_id: location.warehouseId,
                customer_id: customerId,
                expected_delivery_date: new Date(dto.expected_delivery_date),
                quotation_type: dto.quotation_type || 'MANUAL',
                fiscal_razon_social: dto.fiscal_razon_social ?? null,
                walk_in_name: dto.walk_in_name?.trim() || null,
                general_status: 'Creada',
                notes: dto.notes ?? null,
                created_by: userId,
                terminal_user_id: isPos ? userId : null,
                seller_user_id: sellerUserId,
                assigned_seller_user_id: assignedSellerUserId,
                advance_case: advanceCase,
            });
            const saved = await qr.manager.save(quotation_entity_1.Quotation, quotation);
            const lineItems = advanceCase === 'unknown'
                ? [
                    await this.buildAdvanceConceptLine(qr, tenantId, Number(dto.advance_amount), Number(dto.advance_iva_percentage)),
                ]
                : (dto.line_items ?? []);
            if (advanceCase === 'products' && lineItems.length === 0) {
                throw new common_1.BadRequestException('Agrega los productos de la cotización');
            }
            await this.insertLineItems(qr, saved.id, lineItems, userId, tenantId, location.fiscalConfigurationId);
            await this.recomputeTotals(qr, saved, tenantId, dto.global_discount_id);
            if (dto.advance_amount != null) {
                await this.applyAdvanceRequest(qr, saved, tenantId, Number(dto.advance_amount), {
                    usoCfdi: dto.advance_uso_cfdi || 'G01',
                    metodoPago: dto.advance_metodo_pago || 'PUE',
                    advanceCase: advanceCase ?? undefined,
                    stampEnvironment: dto.advance_stamp_environment,
                });
            }
            await qr.commitTransaction();
            committed = true;
            this.generateAndUploadPdf(saved.id, tenantId, userId).catch((err) => {
                this.logger.error('[PDF] Error generando PDF de cotización:', err);
            });
            if (dto.advance_amount != null) {
                const branchId = saved.billing_branch_id ?? location.billingBranchId ?? null;
                this.posShiftsService.notifyCajaArrived({
                    tenantId,
                    branchId,
                    id: saved.id,
                    kind: 'advance',
                    folio: saved.folio,
                });
                if (advanceCase === 'products') {
                    await this.convert(saved.id, { send_to_pos_caja: true, hold_available: true }, tenantId, userId);
                }
            }
            void this.notifySpecialOrders(saved.id, tenantId);
            return this.findOne(saved.id, tenantId);
        }
        catch (err) {
            if (!committed)
                await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async replace(id, dto, tenantId, userId, access) {
        const existing = await this.findOne(id, tenantId, access);
        if (existing.general_status !== 'Creada') {
            throw new common_1.BadRequestException(`No se puede editar una cotización con estado: ${existing.general_status}`);
        }
        if (existing.pos_stage === sales_order_pos_stage_enum_1.SalesOrderPosStage.Caja &&
            Number(existing.advance_requested_total ?? 0) > 0) {
            throw new common_1.BadRequestException('La cotización está en caja. Hay que regresarla a ventas antes de editar.');
        }
        const isPos = (dto.quotation_type || existing.quotation_type) === 'POS';
        const location = await this.resolveLocation(tenantId, {
            ...dto,
            warehouse_id: dto.warehouse_id ?? existing.warehouse_id ?? undefined,
        }, isPos);
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            await qr.manager.delete(quotation_detail_entity_1.QuotationDetail, { quotation_id: id });
            const quotation = await qr.manager.findOne(quotation_entity_1.Quotation, {
                where: { id, tenant_id: tenantId },
            });
            if (!quotation) {
                throw new common_1.NotFoundException(`Cotización no encontrada: ${id}`);
            }
            if (quotation.fiscal_configuration_id !== dto.fiscal_configuration_id && (await (0, company_folio_util_1.foliosPerCompany)(qr.manager, tenantId))) {
                quotation.folio = await this.folioService.generateFolio(tenantId, dto.fiscal_configuration_id);
            }
            quotation.fiscal_configuration_id = dto.fiscal_configuration_id;
            quotation.billing_branch_id = location.billingBranchId;
            quotation.warehouse_id = location.warehouseId;
            if (dto.customer_id != null) {
                quotation.customer_id = dto.customer_id;
            }
            quotation.expected_delivery_date = new Date(dto.expected_delivery_date);
            quotation.quotation_type = dto.quotation_type || quotation.quotation_type || 'MANUAL';
            if (dto.fiscal_razon_social !== undefined) {
                quotation.fiscal_razon_social = dto.fiscal_razon_social;
            }
            if (dto.notes !== undefined) {
                quotation.notes = dto.notes;
            }
            if (dto.seller_user_id) {
                quotation.seller_user_id = dto.seller_user_id;
            }
            quotation.updated_by = userId;
            await qr.manager.save(quotation_entity_1.Quotation, quotation);
            await this.insertLineItems(qr, id, dto.line_items, userId, tenantId, quotation.fiscal_configuration_id);
            await this.recomputeTotals(qr, quotation, tenantId, dto.global_discount_id !== undefined
                ? dto.global_discount_id
                : existing.global_discount_id ?? undefined);
            await qr.commitTransaction();
            this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId).catch((err) => {
                this.logger.error('[PDF] Error regenerando PDF tras editar cotización:', err);
            });
            void this.notifySpecialOrders(id, tenantId);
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
    async findForPosBranch(tenantId, filters) {
        const page = filters.page ?? 1;
        const limit = Math.min(Math.max(filters.limit ?? 200, 1), 200);
        const qb = this.quotationRepo
            .createQueryBuilder('qt')
            .leftJoinAndSelect('qt.customer', 'customer')
            .leftJoinAndSelect('qt.fiscal_configuration', 'fiscal_configuration')
            .leftJoinAndSelect('qt.billing_branch', 'billing_branch')
            .leftJoinAndSelect('qt.warehouse', 'warehouse')
            .leftJoinAndSelect('qt.seller_user', 'seller_user')
            .leftJoinAndSelect('qt.assigned_seller_user', 'assigned_seller_user')
            .where('qt.tenant_id = :tenantId', { tenantId })
            .andWhere('qt.general_status != :cancelled', { cancelled: 'Cancelada' })
            .andWhere('(qt.billing_branch_id = :branchId OR warehouse.billing_branch_id = :branchId)', { branchId: filters.billing_branch_id });
        if (filters.fiscal_configuration_id) {
            qb.andWhere('qt.fiscal_configuration_id = :fiscalId', {
                fiscalId: filters.fiscal_configuration_id,
            });
        }
        if (filters.search?.trim()) {
            qb.andWhere(QUOTATION_PARTY_SEARCH, { s: `%${filters.search.trim()}%` });
        }
        if (filters.has_advance) {
            qb.andWhere('COALESCE(qt.advance_requested_total, 0) > 0.009');
            qb.andWhere(`NOT EXISTS (
          SELECT 1 FROM inv_s_sales_orders paid_so
          WHERE paid_so.id = qt.converted_to_sales_order_id
            AND paid_so.tenant_id = qt.tenant_id
            AND paid_so.payment_status = :paidStatus
        )`, { paidStatus: 'Pagado' });
        }
        const [rows, total] = await qb
            .orderBy('qt.created_at', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();
        const saleIds = [
            ...new Set(rows
                .map((qt) => qt.converted_to_sales_order_id)
                .filter((id) => !!id)),
        ];
        const saleFolios = new Map();
        if (saleIds.length) {
            const sales = await this.dataSource.getRepository(sales_order_entity_1.SalesOrder).find({
                where: { tenant_id: tenantId, id: (0, typeorm_2.In)(saleIds) },
                select: ['id', 'folio'],
            });
            for (const sale of sales) {
                saleFolios.set(sale.id, sale.folio);
            }
        }
        const collectedAdvance = new Set();
        const advanceIds = rows
            .filter((qt) => Number(qt.advance_requested_total ?? 0) > 0.009)
            .map((qt) => qt.id);
        if (advanceIds.length) {
            const stamped = await this.dataSource.query(`SELECT DISTINCT source_id FROM electronic_invoices
          WHERE tenant_id = ? AND source_module = 'quotations' AND invoice_role = 'advance'
            AND stamp_status = 'stamped' AND source_id IN (?)`, [tenantId, advanceIds]);
            for (const row of stamped)
                collectedAdvance.add(row.source_id);
        }
        return {
            data: rows.map((qt) => ({
                ...this.mapLocation(qt),
                converted_sales_order_folio: qt.converted_to_sales_order_id
                    ? (saleFolios.get(qt.converted_to_sales_order_id) ?? null)
                    : null,
                advance_collected: collectedAdvance.has(qt.id),
            })),
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 0,
        };
    }
    async findAll(tenantId, userId, canViewAll, canViewAllBranches, filters) {
        const { search, general_status, quotation_type, fiscal_configuration_id, billing_branch_id, customer_id, assigned_seller_user_id, created_from, created_to, page = 1, limit = 20, sort_by = 'created_at', sort_order = 'DESC', } = filters;
        const qb = this.quotationRepo
            .createQueryBuilder('qt')
            .leftJoinAndSelect('qt.customer', 'customer')
            .leftJoinAndSelect('qt.fiscal_configuration', 'fiscal_configuration')
            .leftJoinAndSelect('qt.billing_branch', 'billing_branch')
            .leftJoinAndSelect('qt.warehouse', 'warehouse')
            .leftJoinAndSelect('qt.seller_user', 'seller_user')
            .leftJoinAndSelect('qt.assigned_seller_user', 'assigned_seller_user')
            .where('qt.tenant_id = :tenantId', { tenantId });
        const scopeUserId = (0, quotation_seller_scope_util_1.resolveQuotationSellerScopeUserId)(canViewAll, userId, assigned_seller_user_id);
        if (scopeUserId) {
            qb.andWhere('(qt.seller_user_id = :scopeUserId OR qt.assigned_seller_user_id = :scopeUserId)', { scopeUserId });
        }
        const assignedBranchIds = canViewAllBranches
            ? []
            : await this.loadAssignedBranchIds(tenantId, userId);
        const scopeBranchIds = (0, quotation_seller_scope_util_1.resolveQuotationBranchScopeIds)(canViewAllBranches, assignedBranchIds, billing_branch_id);
        if (scopeBranchIds) {
            if (scopeBranchIds.length === 0) {
                return {
                    data: [],
                    total: 0,
                    page,
                    limit,
                    totalPages: 0,
                    can_view_all: canViewAll,
                    can_view_all_branches: canViewAllBranches,
                };
            }
            qb.andWhere('(qt.billing_branch_id IN (:...scopeBranchIds) OR (qt.billing_branch_id IS NULL AND warehouse.billing_branch_id IN (:...scopeBranchIds)))', { scopeBranchIds });
        }
        if (search) {
            qb.andWhere(QUOTATION_PARTY_SEARCH, { s: `%${search}%` });
        }
        if (general_status?.length) {
            if (general_status.length === 1) {
                qb.andWhere('qt.general_status = :general_status', {
                    general_status: general_status[0],
                });
            }
            else {
                qb.andWhere('qt.general_status IN (:...general_statuses)', {
                    general_statuses: general_status,
                });
            }
        }
        if (quotation_type) {
            qb.andWhere('qt.quotation_type = :quotation_type', { quotation_type });
        }
        if (fiscal_configuration_id) {
            qb.andWhere('qt.fiscal_configuration_id = :fiscal_configuration_id', {
                fiscal_configuration_id,
            });
        }
        if (customer_id) {
            qb.andWhere('qt.customer_id = :customer_id', { customer_id });
        }
        if (created_from) {
            qb.andWhere('qt.created_at >= :created_from', {
                created_from: new Date(created_from),
            });
        }
        if (created_to) {
            qb.andWhere('qt.created_at <= :created_to', {
                created_to: new Date(created_to),
            });
        }
        const sortCol = sort_by === 'total'
            ? 'qt.total'
            : sort_by === 'folio'
                ? 'qt.folio'
                : 'qt.created_at';
        qb.orderBy(sortCol, sort_order)
            .skip((page - 1) * limit)
            .take(limit);
        const [rows, total] = await qb.getManyAndCount();
        return {
            data: rows.map((qt) => this.mapLocation(qt)),
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            can_view_all: canViewAll,
            can_view_all_branches: canViewAllBranches,
        };
    }
    async listSellers(tenantId, canViewAll) {
        if (!canViewAll) {
            return { can_view_all: false, sellers: [] };
        }
        const sellers = await this.userRepo.find({
            where: { tenant_id: tenantId, pos_user_code: (0, typeorm_2.Not)((0, typeorm_2.IsNull)()) },
            select: ['id', 'first_name', 'last_name', 'email', 'pos_user_code'],
            order: { first_name: 'ASC', last_name: 'ASC' },
        });
        return {
            can_view_all: true,
            sellers: sellers.map((user) => ({
                id: user.id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                pos_user_code: user.pos_user_code,
            })),
        };
    }
    async notifySpecialOrders(quotationId, tenantId) {
        try {
            const rows = await this.dataSource.query(`SELECT q.folio, p.name
         FROM inv_s_quotations q
         INNER JOIN inv_s_quotation_details d ON d.quotation_id = q.id
         INNER JOIN products p ON p.id = d.product_id AND p.is_special_order = 1
         WHERE q.id = ? AND q.tenant_id = ? AND q.general_status = 'Creada'
           AND EXISTS (
             SELECT 1 FROM modules m
             INNER JOIN tenant_modules tc ON tc.module_id = m.id AND tc.tenant_id = q.tenant_id AND tc.is_enabled = 1
             INNER JOIN tenant_modules tp ON tp.module_id = m.parent_module_id AND tp.tenant_id = q.tenant_id AND tp.is_enabled = 1
             WHERE m.code = 'special_orders'
           )`, [quotationId, tenantId]);
            if (!rows.length)
                return;
            this.realtime.emitToTenant(tenantId, 'special-order:quoted', {
                quotation_id: quotationId,
                folio: rows[0].folio,
                products: [...new Set(rows.map((row) => row.name))],
            });
        }
        catch (err) {
            this.logger.warn(`[Sobre pedido] No se pudo avisar a Compras: ${String(err)}`);
        }
    }
    async findOne(id, tenantId, access) {
        const quotation = await this.quotationRepo.findOne({
            where: { id, tenant_id: tenantId },
            relations: [
                'customer',
                'billing_branch',
                'warehouse',
                'warehouse.billing_branch',
                'fiscal_configuration',
                'seller_user',
                'assigned_seller_user',
                'terminal_user',
                'creator',
                'line_items',
                'line_items.product',
                'line_items.product_uom',
                'line_items.product_uom.uom',
                'line_items.product_discount',
                'line_items.base_uom',
                'global_discount',
            ],
        });
        if (!quotation) {
            throw new common_1.NotFoundException(`Cotización no encontrada: ${id}`);
        }
        const scopedAccess = await this.withAssignedBranches(tenantId, access);
        (0, quotation_seller_scope_util_1.assertQuotationSellerAccess)(quotation, scopedAccess);
        (0, quotation_seller_scope_util_1.assertQuotationBranchAccess)(quotation, scopedAccess);
        return quotation;
    }
    async findOneDetail(id, tenantId, access) {
        const quotation = await this.findOne(id, tenantId, access);
        const advance = await this.advanceInvoices.describe(quotation);
        const advancesPosOnly = (0, advances_pos_only_util_1.isAdvancesPosOnly)(quotation.fiscal_configuration);
        const advanceInPos = advancesPosOnly &&
            quotation.general_status === 'Creada' &&
            (Number(quotation.advance_requested_total ?? 0) > 0.009 || !!advance.summary);
        const customerSummary = (0, pos_sale_collection_mapper_1.mapPosCustomer)(quotation.customer);
        const appliedLineDiscounts = (0, quotation_discount_mapper_1.mapAppliedLineDiscountsFromQuotation)(quotation);
        const discountSummary = (0, quotation_discount_mapper_1.mapOrderDiscountSummary)(quotation);
        const quotationTotal = Number(Number(quotation.total || 0).toFixed(2));
        const amountPaid = Number(Number(advance.payment?.amount_mxn ?? advance.summary?.total ?? 0).toFixed(2));
        const amountPending = Number(Math.max(0, quotationTotal - amountPaid).toFixed(2));
        const header = {
            ...this.mapLocation(quotation),
            customer_display_name: customerSummary?.display_name ?? (0, pos_sale_collection_mapper_1.formatCustomerDisplayName)(quotation.customer),
            customer_summary: customerSummary,
            seller_user: (0, pos_sale_collection_mapper_1.mapPosUser)(quotation.seller_user),
            assigned_seller_user: (0, pos_sale_collection_mapper_1.mapPosUser)(quotation.assigned_seller_user),
            terminal_user: (0, pos_sale_collection_mapper_1.mapPosUser)(quotation.terminal_user),
            applied_line_discounts: appliedLineDiscounts,
            applied_global_discount: discountSummary.global_discount,
            discount_summary: discountSummary,
            can_convert: quotation.general_status === 'Creada' && !advanceInPos,
            convert_blocked_reason: advanceInPos ? advances_pos_only_util_1.ADVANCE_IN_POS_MESSAGE : null,
            can_cancel: quotation.general_status === 'Creada' && !advance.blocksCancel && !advanceInPos,
            cancel_blocked_reason: advanceInPos
                ? advances_pos_only_util_1.ADVANCE_IN_POS_MESSAGE
                : advance.blocksCancel
                    ? 'Tiene una factura de anticipo vigente. Cancélala antes de cancelar la cotización.'
                    : null,
            can_edit: quotation.general_status === 'Creada',
            can_edit_lines: quotation.general_status === 'Creada' && !advance.blocksEdit,
            can_edit_notes: quotation.general_status !== 'Cancelada',
            can_send: quotation.general_status !== 'Cancelada',
            amount_paid: amountPaid,
            amount_pending: amountPending,
            advance_invoicing_enabled: advance.enabled,
            advances_pos_only: advancesPosOnly,
            can_stamp_advance: advance.canStamp && !advancesPosOnly,
            can_close_advance: quotation.general_status === 'Creada' &&
                !!advance.summary &&
                !advance.summary.applied,
            advance_invoice: advance.summary,
            advance_payment: advance.payment,
            advance_stamp_environment: quotation.advance_stamp_environment,
            customer_email: quotation.customer?.email?.trim() ||
                quotation.customer?.additional_email?.trim() ||
                null,
            converted_to_sales_order_id: quotation.converted_to_sales_order_id,
        };
        return {
            header,
            line_items: (quotation.line_items ?? []).map(quotation_discount_mapper_1.mapLineItemWithDiscount),
            discount_summary: discountSummary,
            applied_line_discounts: appliedLineDiscounts,
            applied_global_discount: discountSummary.global_discount,
        };
    }
    async updateNotes(id, dto, tenantId, userId, access) {
        const quotation = await this.findOne(id, tenantId, access);
        if (quotation.general_status === 'Cancelada') {
            throw new common_1.BadRequestException('No se pueden editar las notas de una cotización cancelada');
        }
        quotation.notes =
            dto.notes === undefined
                ? quotation.notes
                : dto.notes?.trim()
                    ? dto.notes.trim()
                    : null;
        quotation.updated_by = userId;
        await this.quotationRepo.save(quotation);
        try {
            await this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId);
        }
        catch (err) {
            this.logger.error('[PDF] Error regenerando PDF tras actualizar observaciones:', err);
        }
        return this.findOneDetail(id, tenantId, access);
    }
    assertLinesEditable(quotation) {
        if (quotation.general_status !== 'Creada') {
            throw new common_1.BadRequestException(`No se puede actualizar la línea de la cotización con estado: ${quotation.general_status}`);
        }
    }
    async addLineItem(id, dto, tenantId, userId, access) {
        const existing = await this.findOne(id, tenantId, access);
        this.assertLinesEditable(existing);
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const quotation = await qr.manager.findOne(quotation_entity_1.Quotation, {
                where: { id, tenant_id: tenantId },
            });
            if (!quotation) {
                throw new common_1.NotFoundException(`Cotización no encontrada: ${id}`);
            }
            await this.insertLineItems(qr, id, [dto], userId, tenantId, quotation.fiscal_configuration_id);
            quotation.updated_by = userId;
            await this.recomputeTotals(qr, quotation, tenantId, quotation.global_discount_id ?? undefined);
            await qr.commitTransaction();
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
        this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId).catch((err) => {
            this.logger.error('[PDF] Error regenerando PDF tras agregar línea:', err);
        });
    }
    async updateLineItem(id, lineItemId, dto, tenantId, userId, access) {
        const existing = await this.findOne(id, tenantId, access);
        this.assertLinesEditable(existing);
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const quotation = await qr.manager.findOne(quotation_entity_1.Quotation, {
                where: { id, tenant_id: tenantId },
            });
            if (!quotation) {
                throw new common_1.NotFoundException(`Cotización no encontrada: ${id}`);
            }
            const line = await qr.manager.findOne(quotation_detail_entity_1.QuotationDetail, {
                where: { id: lineItemId, quotation_id: id },
            });
            if (!line) {
                throw new common_1.NotFoundException(`Línea no encontrada: ${lineItemId}`);
            }
            if (dto.quantity !== undefined) {
                line.quantity = dto.quantity;
            }
            if (dto.unit_price !== undefined) {
                line.unit_price = (0, unit_amount_util_1.roundUnitAmount)(dto.unit_price);
            }
            if (dto.notes !== undefined) {
                line.notes = dto.notes?.trim() || null;
            }
            const taxPolicy = await (0, fiscal_tax_policy_util_1.loadFiscalTaxPolicy)(qr.manager, quotation.fiscal_configuration_id, tenantId);
            if (dto.iva_percentage !== undefined || !taxPolicy.ivaEnabled) {
                line.iva_percentage = (0, fiscal_tax_policy_util_1.clampTaxPercentages)(Number(dto.iva_percentage ?? line.iva_percentage ?? 0), 0, taxPolicy).ivaPercentage;
            }
            if (dto.ieps_percentage !== undefined || !taxPolicy.iepsEnabled) {
                line.ieps_percentage = (0, fiscal_tax_policy_util_1.clampTaxPercentages)(0, Number(dto.ieps_percentage ?? line.ieps_percentage ?? 0), taxPolicy).iepsPercentage;
            }
            const productUomId = dto.product_uom_id || line.product_uom_id;
            const productUomRow = await this.resolveProductUom(qr, line.product_id, productUomId, tenantId);
            line.product_uom_id = productUomRow.id;
            const factor = productUomRow.factor || 1;
            line.quantity_base_uom = productUomRow.is_base
                ? Number(line.quantity)
                : Number((Number(line.quantity) * factor).toFixed(3));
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
            this.applyQuotationLineAmounts(line);
            quotation.updated_by = userId;
            await qr.manager.save(quotation_detail_entity_1.QuotationDetail, line);
            await this.recomputeTotals(qr, quotation, tenantId, quotation.global_discount_id ?? undefined);
            await qr.commitTransaction();
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
        this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId).catch((err) => {
            this.logger.error('[PDF] Error regenerando PDF tras editar línea:', err);
        });
    }
    async removeLineItem(id, lineItemId, tenantId, userId, access) {
        const existing = await this.findOne(id, tenantId, access);
        this.assertLinesEditable(existing);
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const quotation = await qr.manager.findOne(quotation_entity_1.Quotation, {
                where: { id, tenant_id: tenantId },
            });
            if (!quotation) {
                throw new common_1.NotFoundException(`Cotización no encontrada: ${id}`);
            }
            const line = await qr.manager.findOne(quotation_detail_entity_1.QuotationDetail, {
                where: { id: lineItemId, quotation_id: id },
            });
            if (!line) {
                throw new common_1.NotFoundException(`Línea no encontrada: ${lineItemId}`);
            }
            const remaining = await qr.manager.count(quotation_detail_entity_1.QuotationDetail, {
                where: { quotation_id: id },
            });
            if (remaining <= 1) {
                throw new common_1.BadRequestException('La cotización debe tener al menos un producto');
            }
            await qr.manager.delete(quotation_detail_entity_1.QuotationDetail, {
                id: lineItemId,
                quotation_id: id,
            });
            quotation.updated_by = userId;
            await this.recomputeTotals(qr, quotation, tenantId, quotation.global_discount_id ?? undefined);
            await qr.commitTransaction();
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
        this.regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId).catch((err) => {
            this.logger.error('[PDF] Error regenerando PDF tras eliminar línea:', err);
        });
    }
    async assertNoAdvanceOutsidePos(id, tenantId) {
        const quotation = await this.quotationRepo.findOne({
            where: { id, tenant_id: tenantId },
            relations: ['fiscal_configuration'],
        });
        if (!quotation || !(0, advances_pos_only_util_1.isAdvancesPosOnly)(quotation.fiscal_configuration))
            return;
        if (quotation.general_status !== 'Creada')
            return;
        const advance = await this.advanceInvoices.describe(quotation);
        if (Number(quotation.advance_requested_total ?? 0) > 0.009 || advance.summary) {
            throw new common_1.BadRequestException(advances_pos_only_util_1.ADVANCE_IN_POS_MESSAGE);
        }
    }
    async cancel(id, tenantId, userId, access) {
        const quotation = await this.findOne(id, tenantId, access);
        if (quotation.general_status === 'Cancelada') {
            throw new common_1.BadRequestException('La cotización ya está cancelada');
        }
        if (quotation.general_status === 'Convertida') {
            throw new common_1.BadRequestException('No se puede cancelar una cotización convertida. Cancela la orden de venta.');
        }
        await this.advanceInvoices.assertQuotationCancellable(quotation);
        quotation.general_status = 'Cancelada';
        quotation.updated_by = userId;
        await this.quotationRepo.save(quotation);
        return this.findOne(id, tenantId, access);
    }
    async cancelAdvance(id, tenantId, userId, motivo = '03', access) {
        const quotation = await this.findOne(id, tenantId, access);
        if (quotation.general_status === 'Cancelada') {
            throw new common_1.BadRequestException('La cotización ya está cancelada');
        }
        const orderId = quotation.converted_to_sales_order_id;
        if (orderId) {
            const [collected] = await this.dataSource.query(`SELECT COUNT(*) AS n FROM pos_sale_collections WHERE sales_order_id = ? AND tenant_id = ?`, [orderId, tenantId]);
            if (Number(collected?.n ?? 0) > 0) {
                throw new common_1.BadRequestException('La venta ya se cobró en caja. Para regresar el dinero haz una devolución de la venta.');
            }
        }
        await this.advanceInvoices.cancelAdvanceChain(quotation, tenantId, userId, motivo);
        if (orderId) {
            const order = await this.dataSource.getRepository(sales_order_entity_1.SalesOrder).findOne({
                where: { id: orderId, tenant_id: tenantId },
            });
            if (order && order.general_status !== 'Cancelada') {
                await this.salesOrderService.cancel(orderId, tenantId, userId);
            }
        }
        await this.quotationRepo.update({ id, tenant_id: tenantId }, {
            general_status: 'Cancelada',
            pos_stage: null,
            pos_caja_opened_at: null,
            pos_caja_opened_by: null,
            updated_by: userId,
        });
        return this.findOne(id, tenantId, access);
    }
    async convert(id, dto, tenantId, userId, access) {
        const quotation = await this.findOne(id, tenantId, access);
        if (quotation.general_status !== 'Creada') {
            throw new common_1.BadRequestException(`Solo se puede convertir una cotización en estado Creada (actual: ${quotation.general_status})`);
        }
        const expectedDate = this.toDateString(quotation.expected_delivery_date);
        const notes = [quotation.notes, dto.notes, `Convertida desde ${quotation.folio}`]
            .filter((part) => part && String(part).trim())
            .join(' | ');
        const lineKinds = (quotation.line_items ?? []).map((line) => line.product?.item_kind ?? product_item_kind_enum_1.ProductItemKind.Goods);
        const hasGoods = lineKinds.some((kind) => kind === product_item_kind_enum_1.ProductItemKind.Goods);
        const hasServices = lineKinds.some((kind) => kind === product_item_kind_enum_1.ProductItemKind.Service);
        const saleScope = hasGoods && hasServices
            ? sales_order_sale_scope_enum_1.SalesOrderSaleScope.Combined
            : hasServices
                ? sales_order_sale_scope_enum_1.SalesOrderSaleScope.Services
                : sales_order_sale_scope_enum_1.SalesOrderSaleScope.Inventory;
        const salesOrderType = (0, quotation_convert_util_1.resolveConvertSalesOrderType)(quotation.quotation_type, dto.send_to_pos_caja);
        const branchId = quotation.billing_branch_id ?? quotation.warehouse?.billing_branch_id ?? null;
        if (salesOrderType === 'POS' && !branchId) {
            throw new common_1.BadRequestException('La cotización no tiene sucursal para enviar a caja POS');
        }
        const warehouseId = salesOrderType === 'POS'
            ? await this.resolveConvertPosWarehouse(tenantId, quotation, branchId)
            : quotation.warehouse_id ?? undefined;
        const sellerUserId = quotation.seller_user_id ?? quotation.assigned_seller_user_id ?? userId;
        const createDto = {
            fiscal_configuration_id: quotation.fiscal_configuration_id,
            billing_branch_id: branchId ?? undefined,
            warehouse_id: warehouseId,
            customer_id: dto.customer_id ?? quotation.customer_id,
            expected_delivery_date: expectedDate,
            sales_order_type: salesOrderType,
            sale_scope: saleScope,
            seller_user_id: salesOrderType === 'POS' ? sellerUserId : quotation.seller_user_id ?? undefined,
            assigned_seller_user_id: quotation.assigned_seller_user_id ?? undefined,
            fiscal_razon_social: quotation.fiscal_razon_social ?? undefined,
            notes,
            global_discount_id: quotation.global_discount_id ?? undefined,
            line_items: (quotation.line_items ?? []).map((line) => ({
                product_id: line.product_id,
                product_uom_id: line.product_uom_id,
                quantity: Number(line.quantity),
                measure: line.measure ? Number(line.measure) : undefined,
                freight_list_id: line.freight_list_id ?? undefined,
                unit_price: (0, quoted_pricing_util_1.quotedUnitPrice)(line.unit_price),
                discount_percentage: Number(line.discount_percentage || 0),
                discount_unit: Number(line.discount_unit || 0),
                product_discount_id: line.product_discount_id ?? undefined,
                iva_percentage: Number(line.iva_percentage || 0),
                ieps_percentage: Number(line.ieps_percentage || 0),
                notes: line.notes?.trim() || undefined,
            })),
        };
        const salesOrder = await this.salesOrderService.create(createDto, tenantId, userId, {
            fromQuotation: true,
            quotedGlobalDiscountAmount: Number(quotation.global_discount_amount || 0),
            holdAvailable: dto.hold_available === true,
        });
        await this.salesOrderService.linkConvertedFromQuotation(salesOrder.id, quotation.id, tenantId);
        const linked = await this.advanceInvoices.attachToSalesOrder(tenantId, userId, quotation.id, salesOrder.id, { applyPayment: dto.hold_available !== true });
        if (linked?.payment_status) {
            salesOrder.payment_status = linked.payment_status;
        }
        quotation.general_status = 'Convertida';
        quotation.converted_to_sales_order_id = salesOrder.id;
        quotation.updated_by = userId;
        await this.quotationRepo.save(quotation);
        return {
            quotation: await this.findOneDetail(id, tenantId, access),
            sales_order: {
                id: salesOrder.id,
                folio: salesOrder.folio,
                general_status: salesOrder.general_status,
                payment_status: salesOrder.payment_status,
                sales_order_type: salesOrder.sales_order_type,
                total: salesOrder.total,
                converted_from_quotation_id: quotation.id,
                sent_to_pos_caja: salesOrderType === 'POS',
                pos_daily_shift_id: salesOrder.pos_daily_shift_id ?? null,
            },
        };
    }
    async resolveConvertPosWarehouse(tenantId, quotation, branchId) {
        if (quotation.warehouse_id) {
            const owned = await this.warehouseRepo.findOne({
                where: { id: quotation.warehouse_id, tenant_id: tenantId },
            });
            if (owned?.billing_branch_id === branchId) {
                return owned.id;
            }
        }
        const warehouse = await this.warehouseRepo.findOne({
            where: {
                tenant_id: tenantId,
                billing_branch_id: branchId,
                status: 'active',
            },
            order: { name: 'ASC' },
        });
        if (!warehouse) {
            throw new common_1.BadRequestException('La sucursal de la cotización no tiene almacén activo para caja POS');
        }
        return warehouse.id;
    }
    async regenerateDocumentoOriginal(id, tenantId, userId, language, keepPrevious = false, access) {
        await this.findOne(id, tenantId, access);
        if (!keepPrevious) {
            await this.documentsService.deleteDocumentsByType(id, QuotationService_1.DOC_TYPE_DOCUMENTO_ORIGINAL);
        }
        await this.generateAndUploadPdf(id, tenantId, userId, language);
        return {
            success: true,
            message: 'DOCUMENTO_ORIGINAL regenerado exitosamente',
            document_language: language,
            keep_previous: keepPrevious,
        };
    }
    async regenerateDocumentoOriginalPreservingLanguage(id, tenantId, userId) {
        const language = await this.documentsService.getLastDocumentLanguage(id, QuotationService_1.DOC_TYPE_DOCUMENTO_ORIGINAL);
        return this.regenerateDocumentoOriginal(id, tenantId, userId, language);
    }
    async generateAndUploadPdf(quotationId, tenantId, userId, language = document_language_enum_1.DocumentLanguage.ES) {
        try {
            const full = await this.loadForPdf(quotationId, tenantId);
            if (!full) {
                this.logger.error(`[PDF] No se pudo cargar cotización: ${quotationId}`);
                return;
            }
            const pdfBuffer = await this.pdfService.generatePdf(full, language);
            const uploadResult = await this.pdfService.uploadPdfToS3(full, pdfBuffer);
            await this.documentsService.uploadDocument(quotationId, QuotationService_1.DOC_TYPE_DOCUMENTO_ORIGINAL, `DOCUMENTO_ORIGINAL_${full.folio}_${language}.pdf`, uploadResult.s3Key, pdfBuffer.length, 'application/pdf', userId, language);
        }
        catch (error) {
            this.logger.error('[PDF] Error en generateAndUploadPdf:', error);
        }
    }
    async loadForPdf(id, tenantId) {
        return this.quotationRepo
            .createQueryBuilder('qt')
            .where('qt.id = :id AND qt.tenant_id = :tenantId', { id, tenantId })
            .leftJoinAndSelect('qt.fiscal_configuration', 'fiscal_config')
            .leftJoinAndSelect('qt.billing_branch', 'billing_branch')
            .leftJoinAndSelect('qt.warehouse', 'warehouse')
            .leftJoinAndSelect('warehouse.billing_branch', 'warehouse_branch')
            .leftJoinAndSelect('qt.customer', 'customer')
            .leftJoinAndSelect('qt.creator', 'creator')
            .leftJoinAndSelect('qt.line_items', 'line_items')
            .leftJoinAndSelect('line_items.product', 'product')
            .leftJoinAndSelect('line_items.product_uom', 'product_uom')
            .leftJoinAndSelect('product_uom.uom', 'uom')
            .leftJoinAndSelect('qt.global_discount', 'global_discount')
            .getOne();
    }
    async insertLineItems(qr, quotationId, lineItems, userId, tenantId, fiscalConfigurationId) {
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
            const detail = qr.manager.create(quotation_detail_entity_1.QuotationDetail, {
                id: (0, uuid_1.v4)(),
                quotation_id: quotationId,
                product_id: item.product_id,
                product_uom_id: productUomRow.id,
                measure: item.measure ? Number(item.measure) : null,
                freight_list_id: item.freight_list_id ?? null,
                notes: item.notes?.trim() || null,
                quantity: item.quantity,
                quantity_base_uom: qty_base,
                base_uom_id: baseUomRow.uom_catalog_id,
                unit_price: (0, unit_amount_util_1.roundUnitAmount)(item.unit_price),
                discount_percentage: discountAmounts.discount_percentage,
                discount_unit: discountAmounts.discount_unit,
                product_discount_id: discountAmounts.product_discount_id,
                iva_percentage: iva_pct,
                iva_unit: Number(item.quantity) > 0 ? line_iva / Number(item.quantity) : 0,
                ieps_percentage: ieps_pct,
                ieps_unit: Number(item.quantity) > 0 ? line_ieps / Number(item.quantity) : 0,
                created_by: userId,
            });
            await qr.manager.save(quotation_detail_entity_1.QuotationDetail, detail);
            saved.push(detail);
        }
        return saved;
    }
    applyQuotationLineAmounts(detail) {
        const qty = Number(detail.quantity);
        const lineSubtotal = qty * Number(detail.unit_price);
        const lineDiscount = qty * Number(detail.discount_unit || 0);
        const taxable = Math.max(lineSubtotal - lineDiscount, 0);
        const lineIva = (taxable * Number(detail.iva_percentage || 0)) / 100;
        const lineIeps = (taxable * Number(detail.ieps_percentage || 0)) / 100;
        detail.iva_unit = qty > 0 ? lineIva / qty : 0;
        detail.ieps_unit = qty > 0 ? lineIeps / qty : 0;
    }
    async applyAdvanceRequest(qr, quotation, tenantId, amount, cfdi = {}) {
        const usoCfdi = cfdi.usoCfdi?.trim().toUpperCase() || null;
        if (usoCfdi && !/^[A-Z]\d{2}$/.test(usoCfdi)) {
            throw new common_1.BadRequestException('El uso CFDI del anticipo no es válido');
        }
        const requested = Number(amount.toFixed(2));
        const total = Number(quotation.total || 0);
        if (!(requested > 0)) {
            throw new common_1.BadRequestException('El anticipo debe ser mayor a 0');
        }
        if (requested - total > 0.01) {
            this.logger.warn(`[Anticipo] ${quotation.folio || quotation.id}: pedido ${requested.toFixed(2)} > total ${total.toFixed(2)} ` +
                `(subtotal ${Number(quotation.subtotal || 0).toFixed(2)}, IVA ${Number(quotation.iva_total || 0).toFixed(2)}, ` +
                `descuento ${Number(quotation.discount_total || 0).toFixed(2)})`);
            throw new common_1.BadRequestException(`El anticipo ($${requested.toFixed(2)}) no puede pasar el total de la cotización ($${total.toFixed(2)})`);
        }
        const fiscal = await qr.manager.findOne(fiscal_configuration_entity_1.FiscalConfiguration, {
            where: { id: quotation.fiscal_configuration_id, tenant_id: tenantId },
        });
        if (!(await (0, tenant_submodule_util_1.isAdvanceInvoicingEnabled)((sql, params) => qr.query(sql, params), fiscal))) {
            throw new common_1.BadRequestException('Esta razón social no tiene activada la factura de anticipo');
        }
        quotation.advance_requested_total = requested;
        quotation.advance_uso_cfdi = usoCfdi || 'G01';
        quotation.advance_metodo_pago = cfdi.metodoPago ?? 'PUE';
        if (cfdi.advanceCase) {
            quotation.advance_case = cfdi.advanceCase;
        }
        if (cfdi.stampEnvironment === 'demo' || cfdi.stampEnvironment === 'production') {
            quotation.advance_stamp_environment = cfdi.stampEnvironment;
        }
        quotation.pos_stage = sales_order_pos_stage_enum_1.SalesOrderPosStage.Caja;
        await qr.manager.save(quotation_entity_1.Quotation, quotation);
    }
    async requestAdvanceFromPos(id, tenantId, amount, cfdi = {}) {
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const quotation = await qr.manager.findOne(quotation_entity_1.Quotation, {
                where: { id, tenant_id: tenantId },
            });
            if (!quotation) {
                throw new common_1.NotFoundException(`Cotización no encontrada: ${id}`);
            }
            await this.applyAdvanceRequest(qr, quotation, tenantId, amount, cfdi);
            await qr.commitTransaction();
            this.posShiftsService.notifyCajaArrived({
                tenantId,
                branchId: quotation.billing_branch_id,
                id: quotation.id,
                kind: 'advance',
                folio: quotation.folio,
            });
            return quotation;
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async recomputeTotals(qr, quotation, tenantId, globalDiscountId) {
        const details = await qr.manager.find(quotation_detail_entity_1.QuotationDetail, {
            where: { quotation_id: quotation.id },
        });
        let subtotal = 0;
        let discount_total = 0;
        let iva_total = 0;
        let ieps_total = 0;
        for (const detail of details) {
            const qty = Number(detail.quantity);
            const line_subtotal = qty * Number(detail.unit_price);
            const line_discount = qty * Number(detail.discount_unit || 0);
            const taxable_subtotal = Math.max(line_subtotal - line_discount, 0);
            subtotal += line_subtotal;
            discount_total += line_discount;
            iva_total += (taxable_subtotal * Number(detail.iva_percentage || 0)) / 100;
            ieps_total += (taxable_subtotal * Number(detail.ieps_percentage || 0)) / 100;
        }
        const globalDiscountAmounts = await this.resolveGlobalDiscountAmounts(tenantId, globalDiscountId, subtotal - discount_total);
        quotation.subtotal = Number(subtotal.toFixed(2));
        quotation.discount_total = Number(discount_total.toFixed(2));
        quotation.global_discount_id = globalDiscountAmounts.global_discount_id;
        quotation.global_discount_amount = globalDiscountAmounts.global_discount_amount;
        quotation.iva_total = Number(iva_total.toFixed(2));
        quotation.ieps_total = Number(ieps_total.toFixed(2));
        quotation.total = Number((subtotal -
            discount_total -
            globalDiscountAmounts.global_discount_amount +
            iva_total +
            ieps_total).toFixed(2));
        await qr.manager.save(quotation_entity_1.Quotation, quotation);
    }
    resolveProductUom(qr, productId, providedUomId, tenantId) {
        return (0, resolve_product_uom_util_1.resolveProductUomForLine)(qr, productId, providedUomId, tenantId);
    }
    async resolveLineDiscountAmounts(tenantId, item, productUomId) {
        if (item.product_discount_id) {
            const discount = await this.productDiscountService.findByIdForOrder(item.product_discount_id, item.product_id, tenantId);
            (0, product_discount_util_1.assertProductDiscountApplicable)(discount, item.product_id, productUomId);
            return {
                ...(0, product_discount_util_1.calculateProductDiscountLineAmounts)(item.unit_price, item.quantity, discount),
                product_discount_id: discount.id,
            };
        }
        const discount_pct = Number(item.discount_percentage || 0);
        const line_subtotal = Number(item.quantity) * Number(item.unit_price);
        const line_discount = (line_subtotal * discount_pct) / 100;
        return {
            discount_percentage: discount_pct,
            discount_unit: Number(item.quantity) > 0 ? line_discount / Number(item.quantity) : 0,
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
    async resolveAssignedSellerUserId(tenantId, customerId, sellerUserId, explicitAssignedSellerId) {
        if (explicitAssignedSellerId) {
            const explicit = await this.userRepo.findOne({
                where: { id: explicitAssignedSellerId, tenant_id: tenantId },
            });
            if (!explicit) {
                throw new common_1.BadRequestException('Comisionado no válido');
            }
            return explicit.id;
        }
        const customer = await this.customerRepo.findOne({
            where: { id: customerId, tenant_id: tenantId },
            select: ['id', 'assigned_seller_user_id'],
        });
        if (customer?.assigned_seller_user_id) {
            return customer.assigned_seller_user_id;
        }
        return sellerUserId;
    }
    async resolveLocation(tenantId, dto, isPos) {
        if (isPos) {
            if (!dto.warehouse_id) {
                throw new common_1.BadRequestException('Las cotizaciones POS requieren warehouse_id');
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
            if (!warehouse?.billing_branch_id) {
                throw new common_1.BadRequestException('El almacén no pertenece a ninguna sucursal');
            }
            billingBranchId = warehouse.billing_branch_id;
        }
        if (!billingBranchId) {
            throw new common_1.BadRequestException('Las cotizaciones manuales requieren billing_branch_id');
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
        return {
            fiscalConfigurationId: dto.fiscal_configuration_id,
            billingBranchId,
            warehouseId,
        };
    }
    async withAssignedBranches(tenantId, access) {
        if (!access || access.canViewAllBranches || access.assignedBranchIds) {
            return access;
        }
        return {
            ...access,
            assignedBranchIds: await this.loadAssignedBranchIds(tenantId, access.userId),
        };
    }
    async loadAssignedBranchIds(tenantId, userId) {
        const rows = await this.userBillingBranchRepo.find({
            where: { tenant_id: tenantId, user_id: userId },
        });
        return [...new Set(rows.map((row) => row.billing_branch_id).filter(Boolean))];
    }
    mapLocation(qt) {
        const branch = qt.billing_branch ?? qt.warehouse?.billing_branch ?? null;
        const fiscal = qt.fiscal_configuration ?? null;
        const { warehouse: _warehouse, seller_user, assigned_seller_user, terminal_user, creator: _creator, ...rest } = qt;
        return {
            ...rest,
            seller_user: (0, pos_sale_collection_mapper_1.mapPosUser)(seller_user),
            assigned_seller_user: (0, pos_sale_collection_mapper_1.mapPosUser)(assigned_seller_user),
            terminal_user: (0, pos_sale_collection_mapper_1.mapPosUser)(terminal_user),
            razon_social: fiscal?.razon_social ?? qt.fiscal_razon_social ?? null,
            sucursal: branch?.code ?? null,
            expires_at: (0, quotation_expiration_util_1.resolveQuotationExpiresAt)(qt.created_at, fiscal?.quotation_expiration_days),
            quotation_expiration_days: fiscal?.quotation_expiration_days ?? null,
            fiscal_configuration: fiscal
                ? {
                    id: fiscal.id,
                    razon_social: fiscal.razon_social,
                    rfc: fiscal.rfc,
                }
                : null,
            billing_branch_id: qt.billing_branch_id ?? qt.warehouse?.billing_branch_id ?? branch?.id ?? null,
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
    async startAdvance(id, dto, tenantId, userId, access) {
        const existing = await this.findOne(id, tenantId, access);
        if (existing.general_status !== 'Creada') {
            throw new common_1.BadRequestException('Solo se pide anticipo de una cotización creada');
        }
        if (existing.pos_stage === sales_order_pos_stage_enum_1.SalesOrderPosStage.Caja &&
            Number(existing.advance_requested_total ?? 0) > 0) {
            throw new common_1.BadRequestException('La cotización ya está en caja');
        }
        const advanceCase = dto.advance_case;
        if (advanceCase === 'unknown' && dto.advance_iva_percentage == null) {
            throw new common_1.BadRequestException('Indica el IVA del anticipo');
        }
        const realLines = (existing.line_items ?? []).filter((line) => !(0, advance_cfdi_util_1.isAdvanceConceptSku)(line.product?.sku));
        if (advanceCase === 'unknown' && realLines.length > 0) {
            throw new common_1.BadRequestException('Esta cotización ya tiene productos. El anticipo se pide sobre ese total.');
        }
        if (advanceCase === 'products' && realLines.length === 0) {
            throw new common_1.BadRequestException('Agrega los productos antes de pedir el anticipo');
        }
        if (dto.walk_in_name !== undefined) {
            await this.quotationRepo.update({ id, tenant_id: tenantId }, { walk_in_name: dto.walk_in_name?.trim() || null });
        }
        if (advanceCase === 'products') {
            await this.requestAdvanceFromPos(id, tenantId, Number(dto.advance_amount), {
                usoCfdi: dto.advance_uso_cfdi || 'G01',
                metodoPago: dto.advance_metodo_pago || 'PUE',
                advanceCase,
                stampEnvironment: dto.advance_stamp_environment,
            });
            return this.findOne(id, tenantId, access);
        }
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            await qr.manager.delete(quotation_detail_entity_1.QuotationDetail, { quotation_id: id });
            const quotation = await qr.manager.findOne(quotation_entity_1.Quotation, {
                where: { id, tenant_id: tenantId },
            });
            if (!quotation) {
                throw new common_1.NotFoundException(`Cotización no encontrada: ${id}`);
            }
            const line = await this.buildAdvanceConceptLine(qr, tenantId, Number(dto.advance_amount), Number(dto.advance_iva_percentage));
            await this.insertLineItems(qr, id, [line], userId, tenantId, quotation.fiscal_configuration_id);
            await this.recomputeTotals(qr, quotation, tenantId, quotation.global_discount_id ?? undefined);
            await this.applyAdvanceRequest(qr, quotation, tenantId, Number(dto.advance_amount), {
                usoCfdi: dto.advance_uso_cfdi || 'G01',
                metodoPago: dto.advance_metodo_pago || 'PUE',
                advanceCase,
                stampEnvironment: dto.advance_stamp_environment,
            });
            await qr.commitTransaction();
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
        const created = await this.findOne(id, tenantId, access);
        this.posShiftsService.notifyCajaArrived({
            tenantId,
            branchId: created.billing_branch_id,
            id: created.id,
            kind: 'advance',
            folio: created.folio,
        });
        return created;
    }
    async completeReturn(id, dto, tenantId, userId, access) {
        const quotation = await this.findOne(id, tenantId, access);
        if (quotation.general_status === 'Convertida' && quotation.converted_to_sales_order_id) {
            return this.completeConvertedAdvance(quotation, dto, tenantId, userId);
        }
        return this.closeAdvance(id, dto, tenantId, userId, access);
    }
    async completeConvertedAdvance(quotation, dto, tenantId, userId) {
        const orderId = quotation.converted_to_sales_order_id;
        if (!orderId) {
            throw new common_1.BadRequestException('La cotización no tiene una venta relacionada');
        }
        const advance = await this.advanceInvoices.requireCloseableAdvance({
            ...quotation,
            general_status: 'Creada',
        });
        if (quotation.customer_id) {
            await this.dataSource.getRepository(sales_order_entity_1.SalesOrder).update({ id: orderId, tenant_id: tenantId }, { customer_id: quotation.customer_id, walk_in_name: null, walk_in_rfc: null, walk_in_phone: null });
        }
        await this.salesOrderService.replacePosCart(orderId, { line_items: dto.line_items, customer_id: quotation.customer_id ?? undefined }, tenantId, userId, { holdAvailable: true });
        const order = await this.salesOrderService.findOne(orderId, tenantId);
        const saleTotal = Number(order.total || 0);
        const paid = Number(advance.total || 0);
        if (saleTotal + 0.009 < paid) {
            throw new common_1.BadRequestException(`Sobran ${(paid - saleTotal).toFixed(2)}. Agrega otro producto.`);
        }
        const difference = Number(Math.max(saleTotal - paid, 0).toFixed(2));
        const regimen = (0, cfdi_regimen_person_util_1.inferReceptorRegimen)(quotation.customer?.fiscal_rfc, quotation.customer?.fiscal_person_type, quotation.customer?.fiscal_regimen);
        await this.advanceInvoices.attachToSalesOrder(tenantId, userId, quotation.id, orderId, { applyPayment: false });
        const applied = await this.orderInvoicing.applyAdvance(orderId, tenantId, userId, {
            uso_cfdi: difference <= 0.01 ? 'S01' : quotation.advance_uso_cfdi || 'G01',
            uso_cfdi_aplicacion: 'G02',
            metodo_pago: 'PUE',
            regimen_fiscal_receptor: regimen,
            environment: dto.environment || quotation.advance_stamp_environment || undefined,
        });
        await this.alignOrderTotalToCfdi(orderId, tenantId, paid, applied.merchandise);
        await this.advanceInvoices.attachToSalesOrder(tenantId, userId, quotation.id, orderId);
        if (difference > 0.01) {
            await this.salesOrderService.placeAdvanceDifferenceInCaja(orderId, tenantId, userId);
        }
        return {
            quotation_id: quotation.id,
            difference,
            sales_order: {
                id: order.id,
                folio: order.folio,
                payment_status: difference > 0.01 ? 'Pendiente' : 'Pagado',
                total: saleTotal,
            },
        };
    }
    async closeAdvance(id, dto, tenantId, userId, access) {
        const quotation = await this.findOne(id, tenantId, access);
        const advance = await this.advanceInvoices.requireCloseableAdvance(quotation);
        const rates = new Set(dto.line_items.map((line) => Number(line.iva_percentage || 0)));
        if (rates.size > 1) {
            throw new common_1.BadRequestException('Todas las líneas tienen que llevar el mismo IVA');
        }
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        let saleTotal = 0;
        try {
            const productIds = [...new Set(dto.line_items.map((line) => line.product_id))];
            const products = await qr.manager.find(product_entity_1.Product, {
                where: { tenant_id: tenantId, id: (0, typeorm_2.In)(productIds) },
            });
            if (products.length !== productIds.length) {
                throw new common_1.BadRequestException('Hay un producto que no existe');
            }
            if (products.some((product) => (0, advance_cfdi_util_1.isAdvanceConceptSku)(product.sku))) {
                throw new common_1.BadRequestException('La venta no lleva el concepto de anticipo. Agrega la mercancía que se va a llevar.');
            }
            await qr.manager.delete(quotation_detail_entity_1.QuotationDetail, { quotation_id: id });
            const current = await qr.manager.findOne(quotation_entity_1.Quotation, {
                where: { id, tenant_id: tenantId },
            });
            if (!current) {
                throw new common_1.NotFoundException(`Cotización no encontrada: ${id}`);
            }
            await this.insertLineItems(qr, id, dto.line_items, userId, tenantId, current.fiscal_configuration_id);
            await this.recomputeTotals(qr, current, tenantId, current.global_discount_id ?? undefined);
            saleTotal = Number(current.total || 0);
            const paid = Number(advance.total || 0);
            if (saleTotal + 0.009 < paid) {
                throw new common_1.BadRequestException(`Sobran ${(paid - saleTotal).toFixed(2)}. Agrega otro producto.`);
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
        const converted = await this.convert(id, { send_to_pos_caja: true }, tenantId, userId, access);
        const order = converted.sales_order;
        const paid = Number(advance.total || 0);
        const difference = Number(Math.max(saleTotal - paid, 0).toFixed(2));
        const regimen = (0, cfdi_regimen_person_util_1.inferReceptorRegimen)(quotation.customer?.fiscal_rfc, quotation.customer?.fiscal_person_type, quotation.customer?.fiscal_regimen);
        try {
            const applied = await this.orderInvoicing.applyAdvance(order.id, tenantId, userId, {
                uso_cfdi: difference <= 0.01 ? 'S01' : quotation.advance_uso_cfdi || 'G01',
                uso_cfdi_aplicacion: 'G02',
                metodo_pago: 'PUE',
                regimen_fiscal_receptor: regimen,
                environment: dto.environment,
            });
            await this.alignOrderTotalToCfdi(order.id, tenantId, paid, applied.merchandise);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'No se pudo timbrar la factura';
            throw new common_1.BadRequestException(`La orden ${order.folio} ya quedó creada. Falta la factura de la mercancía: ${message}`);
        }
        if (difference > 0.01) {
            await this.salesOrderService.placeAdvanceDifferenceInCaja(order.id, tenantId, userId);
        }
        return {
            quotation_id: id,
            difference,
            sales_order: order,
        };
    }
    async alignOrderTotalToCfdi(orderId, tenantId, advanceTotal, merchandise) {
        if (!merchandise)
            return;
        const repo = this.dataSource.getRepository(sales_order_entity_1.SalesOrder);
        const order = await repo.findOne({ where: { id: orderId, tenant_id: tenantId } });
        if (!order)
            return;
        const fiscalTotal = Number((Number(advanceTotal) + Number(merchandise.total || 0)).toFixed(2));
        const delta = Number((fiscalTotal - Number(order.total || 0)).toFixed(2));
        if (delta === 0 || Math.abs(delta) > 0.05)
            return;
        await repo.update({ id: orderId, tenant_id: tenantId }, {
            total: fiscalTotal,
            iva_total: Number((Number(order.iva_total || 0) + delta).toFixed(4)),
        });
        this.logger.log(`[Anticipo] ${order.folio}: total ajustado ${Number(order.total).toFixed(2)} → ${fiscalTotal.toFixed(2)} (redondeo CFDI)`);
    }
    resolveAdvanceCase(dto) {
        if (dto.advance_case === 'unknown' || dto.advance_case === 'products') {
            if (dto.advance_amount == null) {
                throw new common_1.BadRequestException('Indica el monto del anticipo, con IVA');
            }
            return dto.advance_case;
        }
        if (dto.advance_amount == null)
            return null;
        return dto.line_items?.length ? 'products' : 'unknown';
    }
    async buildAdvanceConceptLine(qr, tenantId, amountWithIva, ivaPercentage) {
        if (![0, 8, 16].includes(ivaPercentage)) {
            throw new common_1.BadRequestException('El IVA del anticipo tiene que ser 0, 8 o 16');
        }
        const amount = Number(amountWithIva.toFixed(2));
        if (!(amount > 0)) {
            throw new common_1.BadRequestException('El anticipo tiene que ser mayor a 0');
        }
        let base = ivaPercentage > 0
            ? Number((amount / (1 + ivaPercentage / 100)).toFixed(2))
            : amount;
        const withTax = Number((base * (1 + ivaPercentage / 100)).toFixed(2));
        if (withTax + 0.009 < amount) {
            base = Number((base + 0.01).toFixed(2));
        }
        let product = await qr.manager.findOne(product_entity_1.Product, {
            where: { tenant_id: tenantId, sku: advance_cfdi_util_1.ADVANCE_IDENTIFICATION },
        });
        let productUom = product
            ? await qr.manager.findOne(product_uom_entity_1.ProductUoM, {
                where: { product_id: product.id, is_base: true },
            })
            : null;
        if (!product || !productUom) {
            const uom = await this.ensureAdvanceUom(qr, tenantId);
            if (!product) {
                product = await qr.manager.save(product_entity_1.Product, qr.manager.create(product_entity_1.Product, {
                    tenant_id: tenantId,
                    sku: advance_cfdi_util_1.ADVANCE_IDENTIFICATION,
                    name: advance_cfdi_util_1.ADVANCE_DESCRIPTION,
                    description: 'Concepto de la factura de anticipo. No es mercancía.',
                    is_active: true,
                    item_kind: product_item_kind_enum_1.ProductItemKind.Service,
                    sat_clave: advance_cfdi_util_1.ADVANCE_SAT_CLAVE,
                }));
            }
            productUom = await qr.manager.save(product_uom_entity_1.ProductUoM, qr.manager.create(product_uom_entity_1.ProductUoM, {
                product_id: product.id,
                uom_catalog_id: uom.id,
                factor: 1,
                is_base: true,
            }));
        }
        return {
            product_id: product.id,
            product_uom_id: productUom.id,
            quantity: 1,
            unit_price: base,
            iva_percentage: ivaPercentage,
            ieps_percentage: 0,
        };
    }
    async ensureAdvanceUom(qr, tenantId) {
        const rows = await qr.manager.find(uom_catalog_entity_1.UoMCatalog, {
            where: { tenant_id: tenantId },
            order: { name: 'ASC' },
        });
        const preferred = rows.find((row) => ['actividad', 'act', 'servicio', 'pieza', 'pza'].includes(row.name.trim().toLowerCase()));
        if (preferred)
            return preferred;
        if (rows[0])
            return rows[0];
        return qr.manager.save(uom_catalog_entity_1.UoMCatalog, qr.manager.create(uom_catalog_entity_1.UoMCatalog, {
            tenant_id: tenantId,
            name: 'Actividad',
            description: 'Unidad del anticipo',
        }));
    }
    toDateString(value) {
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
            return value.slice(0, 10);
        }
        const date = new Date(value);
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
};
exports.QuotationService = QuotationService;
exports.QuotationService = QuotationService = QuotationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(quotation_entity_1.Quotation)),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(user_billing_branch_entity_1.UserBillingBranch)),
    __param(3, (0, typeorm_1.InjectRepository)(customer_entity_1.Customer)),
    __param(4, (0, typeorm_1.InjectRepository)(billing_branch_entity_1.BillingBranch)),
    __param(5, (0, typeorm_1.InjectRepository)(warehouse_entity_1.Warehouse)),
    __param(9, (0, common_1.Inject)((0, common_1.forwardRef)(() => pos_shifts_service_1.PosShiftsService))),
    __param(14, (0, common_1.Inject)((0, common_1.forwardRef)(() => sales_order_service_1.SalesOrderService))),
    __param(15, (0, common_1.Inject)((0, common_1.forwardRef)(() => sales_order_invoicing_service_1.SalesOrderInvoicingService))),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        quotation_folio_service_1.QuotationFolioService,
        realtime_gateway_1.RealtimeGateway,
        typeorm_2.DataSource,
        pos_shifts_service_1.PosShiftsService,
        product_discount_service_1.ProductDiscountService,
        global_discount_service_1.GlobalDiscountService,
        quotation_pdf_service_1.QuotationPdfService,
        quotation_documents_service_1.QuotationDocumentsService,
        sales_order_service_1.SalesOrderService,
        sales_order_invoicing_service_1.SalesOrderInvoicingService,
        quotation_advance_invoice_service_1.QuotationAdvanceInvoiceService])
], QuotationService);
const QUOTATION_PARTY_SEARCH = `(qt.folio LIKE :s
  OR customer.name LIKE :s
  OR customer.lastname LIKE :s
  OR customer.company_name LIKE :s
  OR customer.fiscal_razon_social LIKE :s
  OR customer.fiscal_rfc LIKE :s
  OR customer.email LIKE :s
  OR customer.phone LIKE :s
  OR customer.additional_name LIKE :s
  OR customer.additional_phone LIKE :s
  OR CONCAT(customer.name, ' ', COALESCE(customer.lastname, '')) LIKE :s)`;
//# sourceMappingURL=quotation.service.js.map