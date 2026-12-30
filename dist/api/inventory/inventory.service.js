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
var InventoryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryService = void 0;
const price_list_order_util_1 = require("../products/utils/price-list-order.util");
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const inventory_batch_entity_1 = require("../../entities/purchase-orders/inventory-batch.entity");
const inventory_transfer_line_entity_1 = require("../../entities/inventory/inventory-transfer-line.entity");
const inventory_audit_line_entity_1 = require("../../entities/inventory/inventory-audit-line.entity");
const inventory_audit_status_enum_1 = require("../../entities/inventory/inventory-audit-status.enum");
const product_entity_1 = require("../../entities/products/product.entity");
const product_item_kind_enum_1 = require("../../entities/products/product-item-kind.enum");
const product_price_entity_1 = require("../../entities/products/product-price.entity");
const product_discount_entity_1 = require("../../entities/products/product-discount.entity");
const product_uom_entity_1 = require("../../entities/products/product-uom.entity");
const product_vendor_cost_entity_1 = require("../../entities/products/product-vendor-cost.entity");
const product_discount_util_1 = require("../products/utils/product-discount.util");
const user_entity_1 = require("../../entities/users/user.entity");
const user_billing_branch_entity_1 = require("../../entities/users/user-billing-branch.entity");
const warehouse_entity_1 = require("../../entities/warehouse/warehouse.entity");
const fiscal_configuration_entity_1 = require("../../entities/billing/fiscal-configuration.entity");
const billing_branch_entity_1 = require("../../entities/billing/billing-branch.entity");
const uom_catalog_entity_1 = require("../../entities/uom-catalog/uom-catalog.entity");
const s3_service_1 = require("../../common/services/s3.service");
const tenant_submodule_util_1 = require("../rbac/utils/tenant-submodule.util");
const fiscal_tax_policy_util_1 = require("../billing/utils/fiscal-tax-policy.util");
const purchase_order_vendor_invoice_util_1 = require("../purchase-orders/utils/purchase-order-vendor-invoice.util");
const pedimento_number_util_1 = require("../purchase-orders/utils/pedimento-number.util");
const inventory_location_filter_util_1 = require("./utils/inventory-location-filter.util");
const inventory_measure_util_1 = require("./utils/inventory-measure.util");
const product_search_rank_util_1 = require("./utils/product-search-rank.util");
const product_search_correction_util_1 = require("../products/utils/product-search-correction.util");
const pos_branch_stock_util_1 = require("./utils/pos-branch-stock.util");
const inventory_batch_movements_service_1 = require("./services/inventory-batch-movements.service");
const inventory_batch_movements_1 = require("./constants/inventory-batch-movements");
const inventory_margin_util_1 = require("./utils/inventory-margin.util");
const sale_price_currency_util_1 = require("../products/utils/sale-price-currency.util");
const UNIT_COST_SQL = `(
  CASE WHEN pod.id IS NULL AND batch.unit_cost_mxn IS NOT NULL THEN batch.unit_cost_mxn ELSE (
  CASE
    WHEN pod.real_unit_cost_mxn IS NOT NULL THEN pod.real_unit_cost_mxn
    ELSE COALESCE(pod.received_original_unit_total, pod.unit_total, 0)
  END
  * CASE
      WHEN pod.received_converted_quantity IS NOT NULL
       AND pod.received_converted_quantity > 0
       AND pod.received_original_quantity IS NOT NULL
       AND pod.received_original_quantity > 0
      THEN pod.received_original_quantity / pod.received_converted_quantity
      ELSE 1
    END
  ) END
)`;
const BRANCH_SUMMARY_PAGE_MAX = 40;
const SIGNED_PHOTO_CACHE_MS = 8 * 60 * 1000;
function parseMeasureOptions(raw) {
    if (raw == null || raw === '')
        return [];
    try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!Array.isArray(parsed))
            return [];
        return parsed.map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
    }
    catch {
        return [];
    }
}
const HELD_ORDER_STATUSES = ['Creada', 'Reservada', 'En Selección', 'Lista para envío', 'Lista para entrega', 'En cola'];
let InventoryService = InventoryService_1 = class InventoryService {
    inventoryBatchRepo;
    productRepo;
    transferLineRepo;
    auditLineRepo;
    productPriceRepo;
    productDiscountRepo;
    productUomRepo;
    productVendorCostRepo;
    userRepo;
    branchAssignmentRepo;
    warehouseRepo;
    fiscalConfigRepo;
    billingBranchRepo;
    uomCatalogRepo;
    s3Service;
    batchMovementsService;
    logger = new common_1.Logger(InventoryService_1.name);
    signedPhotoCache = new Map();
    constructor(inventoryBatchRepo, productRepo, transferLineRepo, auditLineRepo, productPriceRepo, productDiscountRepo, productUomRepo, productVendorCostRepo, userRepo, branchAssignmentRepo, warehouseRepo, fiscalConfigRepo, billingBranchRepo, uomCatalogRepo, s3Service, batchMovementsService) {
        this.inventoryBatchRepo = inventoryBatchRepo;
        this.productRepo = productRepo;
        this.transferLineRepo = transferLineRepo;
        this.auditLineRepo = auditLineRepo;
        this.productPriceRepo = productPriceRepo;
        this.productDiscountRepo = productDiscountRepo;
        this.productUomRepo = productUomRepo;
        this.productVendorCostRepo = productVendorCostRepo;
        this.userRepo = userRepo;
        this.branchAssignmentRepo = branchAssignmentRepo;
        this.warehouseRepo = warehouseRepo;
        this.fiscalConfigRepo = fiscalConfigRepo;
        this.billingBranchRepo = billingBranchRepo;
        this.uomCatalogRepo = uomCatalogRepo;
        this.s3Service = s3Service;
        this.batchMovementsService = batchMovementsService;
    }
    async getSignedPhotoUrl(photoKey) {
        if (!photoKey)
            return null;
        const cached = this.signedPhotoCache.get(photoKey);
        if (cached && cached.expiresAt > Date.now()) {
            return cached.url;
        }
        const url = await this.s3Service.getSignedUrl(photoKey, 900).catch(() => photoKey);
        if (url) {
            this.signedPhotoCache.set(photoKey, {
                url,
                expiresAt: Date.now() + SIGNED_PHOTO_CACHE_MS,
            });
        }
        return url;
    }
    async getLocationTree(tenantId) {
        const fiscals = await this.fiscalConfigRepo.find({
            where: { tenant_id: tenantId },
            order: { created_at: 'DESC' },
        });
        const branches = await this.billingBranchRepo
            .createQueryBuilder('branch')
            .innerJoin('branch.fiscal_configuration', 'fc')
            .where('fc.tenant_id = :tenantId', { tenantId })
            .orderBy('branch.code', 'ASC')
            .getMany();
        const warehouses = await this.warehouseRepo.find({
            where: { tenant_id: tenantId },
            order: { name: 'ASC' },
        });
        const warehousesByBranch = new Map();
        for (const warehouse of warehouses) {
            if (!warehouse.billing_branch_id)
                continue;
            const list = warehousesByBranch.get(warehouse.billing_branch_id) ?? [];
            list.push(warehouse);
            warehousesByBranch.set(warehouse.billing_branch_id, list);
        }
        const branchesByFiscal = new Map();
        for (const branch of branches) {
            const list = branchesByFiscal.get(branch.fiscal_configuration_id) ?? [];
            list.push(branch);
            branchesByFiscal.set(branch.fiscal_configuration_id, list);
        }
        return {
            data: fiscals.map((fiscal) => ({
                id: fiscal.id,
                razon_social: fiscal.razon_social,
                rfc: fiscal.rfc,
                status: fiscal.status,
                iva_enabled: (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.iva_enabled, true),
                ieps_enabled: (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.ieps_enabled, true),
                multi_fiscal_transfers_enabled: (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.multi_fiscal_transfers_enabled, true),
                is_default: (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.is_default, false),
                branches: (branchesByFiscal.get(fiscal.id) ?? []).map((branch) => ({
                    id: branch.id,
                    name: branch.code,
                    status: branch.status,
                    warehouses: (warehousesByBranch.get(branch.id) ?? []).map((warehouse) => ({
                        id: warehouse.id,
                        name: warehouse.name,
                        status: warehouse.status,
                    })),
                })),
            })),
        };
    }
    async getStats(tenantId, filters) {
        await this.assertLocationHierarchy(tenantId, filters);
        const totals = await this.buildStatsBaseQuery(tenantId, filters)
            .select('COUNT(batch.id)', 'total_batches')
            .addSelect('SUM(CASE WHEN batch.available_quantity > 0 THEN 1 ELSE 0 END)', 'batches_with_stock')
            .addSelect('COUNT(DISTINCT batch.product_id)', 'total_products')
            .addSelect('COUNT(DISTINCT CASE WHEN batch.available_quantity > 0 THEN batch.product_id END)', 'products_with_stock')
            .addSelect('COUNT(DISTINCT batch.warehouse_id)', 'total_warehouses')
            .addSelect('COALESCE(SUM(batch.available_quantity), 0)', 'total_available_quantity')
            .addSelect('COALESCE(SUM(batch.initial_quantity), 0)', 'total_initial_quantity')
            .getRawOne();
        const byProductUom = await this.buildStatsBaseQuery(tenantId, filters)
            .andWhere('batch.available_quantity > 0')
            .select('batch.product_id', 'product_id')
            .addSelect('batch.uom_id', 'uom_id')
            .addSelect('COALESCE(SUM(batch.available_quantity), 0)', 'qty')
            .addSelect(`COALESCE(SUM(batch.available_quantity * ${UNIT_COST_SQL}), 0)`, 'po_cost')
            .addSelect(`COALESCE(SUM(CASE
          WHEN pod.id IS NOT NULL
           AND (pod.unit_total IS NOT NULL OR pod.received_original_unit_total IS NOT NULL)
          THEN batch.available_quantity
          WHEN pod.id IS NULL AND batch.unit_cost_mxn IS NOT NULL
          THEN batch.available_quantity
          ELSE 0 END), 0)`, 'qty_with_po_cost')
            .addSelect('COUNT(batch.id)', 'batches')
            .groupBy('batch.product_id')
            .addGroupBy('batch.uom_id')
            .getRawMany();
        const productIds = Array.from(new Set(byProductUom.map((row) => row.product_id).filter(Boolean)));
        const uomIds = Array.from(new Set(byProductUom.map((row) => row.uom_id).filter(Boolean)));
        const [priceMap, costMaps] = await Promise.all([
            this.buildPriceMap(tenantId, productIds, uomIds),
            this.buildCostMap(productIds),
        ]);
        let totalSaleValue = 0;
        let totalCost = 0;
        let quantityWithoutPrice = 0;
        let productsWithoutPrice = 0;
        let batchesWithoutCost = 0;
        let quantityWithoutCost = 0;
        for (const row of byProductUom) {
            const qty = this.parseDecimal(row.qty);
            const poCost = this.parseDecimal(row.po_cost);
            const qtyWithPoCost = this.parseDecimal(row.qty_with_po_cost);
            const batches = this.parseIntSafe(row.batches);
            const suggested = (0, inventory_margin_util_1.pickMarginPriceOption)(priceMap.get(`${row.product_id}|${row.uom_id}`));
            const unitPrice = suggested ? this.parseDecimal(suggested.price) : 0;
            const vendorUnitCost = costMaps.byProductUom.get(`${row.product_id}|${row.uom_id}`)
                ?? costMaps.byProduct.get(row.product_id)
                ?? 0;
            if (!suggested) {
                productsWithoutPrice += 1;
                quantityWithoutPrice += qty;
            }
            const qtyWithoutPoCost = Math.max(qty - qtyWithPoCost, 0);
            const lineCost = poCost + qtyWithoutPoCost * vendorUnitCost;
            totalSaleValue += qty * unitPrice;
            totalCost += lineCost;
            if (poCost <= 0 && vendorUnitCost <= 0) {
                batchesWithoutCost += batches;
                quantityWithoutCost += qty;
            }
        }
        const totalBatches = this.parseIntSafe(totals?.total_batches);
        const batchesWithStock = this.parseIntSafe(totals?.batches_with_stock);
        const totalAvailable = this.parseDecimal(totals?.total_available_quantity);
        const grossMargin = totalSaleValue - totalCost;
        return {
            total_batches: totalBatches,
            batches_with_stock: batchesWithStock,
            batches_depleted: Math.max(totalBatches - batchesWithStock, 0),
            total_products: this.parseIntSafe(totals?.total_products),
            products_with_stock: this.parseIntSafe(totals?.products_with_stock),
            total_warehouses: this.parseIntSafe(totals?.total_warehouses),
            total_available_quantity: this.formatQty(totalAvailable),
            total_initial_quantity: this.formatQty(this.parseDecimal(totals?.total_initial_quantity)),
            total_cost: this.formatMoney(totalCost),
            total_sale_value: this.formatMoney(totalSaleValue),
            average_unit_cost: this.formatMoney(totalAvailable > 0 ? totalCost / totalAvailable : 0),
            average_unit_price: this.formatMoney(totalAvailable > 0 ? totalSaleValue / totalAvailable : 0),
            gross_margin: this.formatMoney(grossMargin),
            gross_margin_percentage: this.formatMoney(totalSaleValue > 0 ? (grossMargin / totalSaleValue) * 100 : 0),
            batches_without_cost: batchesWithoutCost,
            quantity_without_cost: this.formatQty(quantityWithoutCost),
            products_without_price: productsWithoutPrice,
            quantity_without_price: this.formatQty(quantityWithoutPrice),
        };
    }
    buildStatsBaseQuery(tenantId, filters) {
        const query = this.inventoryBatchRepo
            .createQueryBuilder('batch')
            .leftJoin('batch.warehouse', 'warehouse')
            .leftJoin('warehouse.billing_branch', 'billing_branch')
            .leftJoin('billing_branch.fiscal_configuration', 'fiscal_configuration')
            .leftJoin('batch.purchase_order_detail', 'pod')
            .where('batch.tenant_id = :tenantId', { tenantId });
        (0, inventory_location_filter_util_1.applyInventoryLocationFilters)(query, filters);
        return query;
    }
    parseDecimal(value) {
        const parsed = parseFloat(String(value ?? 0));
        return Number.isFinite(parsed) ? parsed : 0;
    }
    hasAvailableStock(quantity) {
        return this.parseDecimal(quantity) > 0;
    }
    parseIntSafe(value) {
        const parsed = parseInt(String(value ?? 0), 10);
        return Number.isFinite(parsed) ? parsed : 0;
    }
    formatMoney(value) {
        return (Number.isFinite(value) ? value : 0).toFixed(2);
    }
    formatQty(value) {
        return (Number.isFinite(value) ? value : 0).toFixed(3);
    }
    mapLocationFields(warehouse) {
        const branch = warehouse?.billing_branch ?? null;
        const fiscal = branch?.fiscal_configuration ?? null;
        return {
            fiscal_configuration_id: fiscal?.id ?? branch?.fiscal_configuration_id ?? null,
            razon_social: fiscal?.razon_social ?? null,
            billing_branch_id: warehouse?.billing_branch_id ?? null,
            sucursal: branch?.code ?? null,
        };
    }
    async assertLocationHierarchy(tenantId, filters) {
        (0, inventory_location_filter_util_1.assertInventoryLocationCascade)(filters);
        if (filters.billing_branch_id && filters.fiscal_configuration_id) {
            const branch = await this.billingBranchRepo
                .createQueryBuilder('branch')
                .innerJoin('branch.fiscal_configuration', 'fc')
                .where('branch.id = :branchId', { branchId: filters.billing_branch_id })
                .andWhere('fc.id = :fiscalId', { fiscalId: filters.fiscal_configuration_id })
                .andWhere('fc.tenant_id = :tenantId', { tenantId })
                .getOne();
            if (!branch) {
                throw new common_1.BadRequestException('La sucursal no pertenece a la razón social seleccionada');
            }
        }
        if (filters.warehouse_id && filters.billing_branch_id) {
            const warehouse = await this.warehouseRepo.findOne({
                where: {
                    id: filters.warehouse_id,
                    tenant_id: tenantId,
                    billing_branch_id: filters.billing_branch_id,
                },
            });
            if (!warehouse) {
                throw new common_1.BadRequestException('El almacén no pertenece a la sucursal seleccionada');
            }
        }
    }
    async getPosTerminalInventorySummary(tenantId, terminalUserId, filters) {
        const terminalUser = await this.userRepo.findOne({
            where: { id: terminalUserId, tenant_id: tenantId, is_pos_user: true },
            relations: ['billing_branch'],
        });
        if (!terminalUser) {
            throw new common_1.NotFoundException('Usuario POS no encontrado');
        }
        if (!terminalUser.billing_branch_id) {
            throw new common_1.BadRequestException('El usuario POS no tiene una sucursal asignada');
        }
        const branchId = await this.resolvePosInventoryBranchId(terminalUser, tenantId, filters.billing_branch_id);
        let unstockedProducts;
        if (!filters.only_available) {
            if (filters.include_unstocked) {
                unstockedProducts = 'all';
            }
            else if (await (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.productRepo.query(sql, params), tenantId, tenant_submodule_util_1.PRODUCT_FREIGHT_SUBMODULE)) {
                unstockedProducts = 'freight';
            }
        }
        const summaryFor = (current) => this.getBranchInventorySummary(tenantId, branchId, current, {
            unstockedProducts,
            emptyWarehousesMessage: 'No se encontraron almacenes para la sucursal de la terminal',
            warehouseMismatchMessage: 'El almacén seleccionado no pertenece a la sucursal de esta terminal POS. Omita warehouse_id o use un almacén de la lista.',
            pageMax: 40,
        });
        const summary = await summaryFor(filters);
        if (summary.data?.length || !filters.search?.trim() || (filters.page ?? 1) > 1)
            return summary;
        const fixed = await (0, product_search_correction_util_1.findCorrectedProductSearch)((sql, params) => this.productRepo.query(sql, params), tenantId, filters.search);
        return fixed ? summaryFor({ ...filters, search: fixed }) : summary;
    }
    async getPosCategories(tenantId, billingBranchId) {
        const branchFilter = billingBranchId
            ? `AND EXISTS (
           SELECT 1 FROM inv_s_batches stock
           JOIN warehouses w ON w.id = stock.warehouse_id
          WHERE stock.product_id = p.id AND stock.tenant_id = p.tenant_id AND w.billing_branch_id = ?
         )`
            : '';
        const rows = await this.productRepo.query(`SELECT c.id, c.name, COUNT(p.id) AS products
         FROM categories c
         JOIN products p ON p.category_id = c.id AND p.tenant_id = c.tenant_id AND p.is_active = 1
              ${branchFilter}
        WHERE c.tenant_id = ? AND c.status = 'active'
        GROUP BY c.id, c.name, c.display_order
        ORDER BY c.display_order ASC, c.name ASC`, billingBranchId ? [billingBranchId, tenantId] : [tenantId]);
        return { data: rows.map((row) => ({ id: row.id, name: row.name, products: Number(row.products) })) };
    }
    async getPosBranchStock(tenantId, search) {
        const term = (search ?? '').trim().slice(0, 80);
        if ((0, product_search_rank_util_1.parseProductSearchTokens)(term).length === 0) {
            throw new common_1.BadRequestException('Escribe un producto o número de pieza');
        }
        const branchRows = await this.billingBranchRepo
            .createQueryBuilder('branch')
            .innerJoin('branch.fiscal_configuration', 'fc')
            .where('fc.tenant_id = :tenantId', { tenantId })
            .andWhere('branch.status = :branchActive', { branchActive: 1 })
            .orderBy('branch.code', 'ASC')
            .addOrderBy('branch.city', 'ASC')
            .select(['branch.id', 'branch.code', 'branch.city'])
            .getMany();
        const branches = branchRows.map((branch) => ({
            id: branch.id,
            name: branch.code,
            city: branch.city?.trim() || null,
        }));
        const productQb = this.productRepo
            .createQueryBuilder('product')
            .select('product.id', 'id')
            .addSelect('product.sku', 'sku')
            .addSelect('product.name', 'name')
            .where('product.tenant_id = :tenantId', { tenantId })
            .andWhere('product.item_kind = :goodsKind', { goodsKind: product_item_kind_enum_1.ProductItemKind.Goods })
            .andWhere('product.is_active = :productActive', { productActive: true });
        (0, product_search_rank_util_1.applyProductSearchFilter)(productQb, term);
        const ranked = (0, product_search_rank_util_1.applyProductSearchOrder)(productQb, term, false);
        if (!ranked) {
            productQb.orderBy('product.name', 'ASC');
        }
        const found = await productQb
            .limit(pos_branch_stock_util_1.POS_BRANCH_STOCK_PRODUCT_LIMIT + 1)
            .getRawMany();
        const hasMore = found.length > pos_branch_stock_util_1.POS_BRANCH_STOCK_PRODUCT_LIMIT;
        const products = found
            .slice(0, pos_branch_stock_util_1.POS_BRANCH_STOCK_PRODUCT_LIMIT)
            .map((row) => ({
            id: String(row.id ?? ''),
            sku: String(row.sku ?? ''),
            name: String(row.name ?? ''),
        }))
            .filter((row) => row.id);
        if (products.length === 0) {
            return { search: term, has_more: false, branches, products: [] };
        }
        const qtyRows = await this.inventoryBatchRepo
            .createQueryBuilder('batch')
            .innerJoin('batch.warehouse', 'warehouse')
            .leftJoin('batch.uom', 'uom')
            .select('batch.product_id', 'product_id')
            .addSelect('warehouse.billing_branch_id', 'billing_branch_id')
            .addSelect('COALESCE(SUM(batch.available_quantity), 0)', 'quantity')
            .addSelect('MAX(uom.name)', 'uom_name')
            .where('batch.tenant_id = :tenantId', { tenantId })
            .andWhere('batch.product_id IN (:...productIds)', {
            productIds: products.map((row) => row.id),
        })
            .andWhere('warehouse.billing_branch_id IS NOT NULL')
            .groupBy('batch.product_id')
            .addGroupBy('warehouse.billing_branch_id')
            .getRawMany();
        return {
            search: term,
            has_more: hasMore,
            branches,
            products: (0, pos_branch_stock_util_1.buildPosBranchStockProducts)(products, branches, qtyRows.map((row) => ({
                product_id: String(row.product_id ?? ''),
                billing_branch_id: String(row.billing_branch_id ?? ''),
                quantity: this.parseDecimal(row.quantity),
                uom_name: row.uom_name ? String(row.uom_name) : null,
            }))),
        };
    }
    async resolvePosInventoryBranchId(user, tenantId, requestedBranchId) {
        const requested = requestedBranchId?.trim();
        if (!requested || requested === user.billing_branch_id) {
            return user.billing_branch_id;
        }
        const rows = await this.branchAssignmentRepo.find({
            where: { tenant_id: tenantId, user_id: user.id },
        });
        const allowed = rows.length === 0
            ? user.billing_branch_id == null
            : rows.some((row) => row.billing_branch_id === requested);
        if (!allowed) {
            throw new common_1.BadRequestException('La sucursal no está asignada a este usuario');
        }
        return requested;
    }
    async getBranchInventorySummary(tenantId, billingBranchId, filters, options) {
        const branch = await this.billingBranchRepo.findOne({
            where: { id: billingBranchId },
            relations: ['fiscal_configuration'],
        });
        if (!branch || branch.fiscal_configuration?.tenant_id !== tenantId) {
            throw new common_1.NotFoundException('Sucursal no encontrada');
        }
        if (filters.fiscal_configuration_id &&
            branch.fiscal_configuration_id !== filters.fiscal_configuration_id) {
            throw new common_1.BadRequestException('La sucursal no pertenece a la razón social seleccionada');
        }
        const branchWarehouses = await this.warehouseRepo.find({
            where: { tenant_id: tenantId, billing_branch_id: billingBranchId },
            select: ['id', 'name', 'status'],
            order: { name: 'ASC' },
        });
        if (branchWarehouses.length === 0) {
            throw new common_1.NotFoundException({
                message: options?.emptyWarehousesMessage ??
                    'No se encontraron almacenes para la sucursal',
                billing_branch_id: billingBranchId,
                warehouses: [],
            });
        }
        const availableWarehouseIds = new Set(branchWarehouses.map((w) => w.id));
        const selectedWarehouseId = filters.warehouse_id?.trim() || undefined;
        if (selectedWarehouseId && !availableWarehouseIds.has(selectedWarehouseId)) {
            throw new common_1.BadRequestException({
                message: options?.warehouseMismatchMessage ??
                    'El almacén seleccionado no pertenece a la sucursal. Omita warehouse_id o use un almacén de la lista.',
                billing_branch_id: billingBranchId,
                warehouses: branchWarehouses.map((w) => ({
                    id: w.id,
                    name: w.name,
                    status: w.status,
                })),
            });
        }
        const targetWarehouseIds = selectedWarehouseId
            ? [selectedWarehouseId]
            : branchWarehouses.map((w) => w.id);
        const page = filters.page && filters.page > 0 ? filters.page : 1;
        const limitRaw = filters.limit && filters.limit > 0 ? filters.limit : 20;
        const limit = Math.min(limitRaw, options?.pageMax ?? BRANCH_SUMMARY_PAGE_MAX);
        const skip = (page - 1) * limit;
        const searchTerm = filters.search?.trim();
        const matchingProductIds = await this.findBranchSummaryProductIds(tenantId, targetWarehouseIds, filters, skip, limit + 1, options?.unstockedProducts);
        const hasMore = matchingProductIds.length > limit;
        const pageProductIds = matchingProductIds.slice(0, limit);
        const emptyResponse = {
            billing_branch_id: billingBranchId,
            fiscal_configuration_id: options?.fiscalConfigurationId ?? branch.fiscal_configuration_id ?? null,
            warehouses: branchWarehouses.map((w) => ({
                id: w.id,
                name: w.name,
                status: w.status,
            })),
            applied_warehouse_id: selectedWarehouseId ?? null,
            data: [],
            total: skip + pageProductIds.length + (hasMore ? 1 : 0),
            page,
            limit,
            totalPages: hasMore ? page + 1 : page,
        };
        if (pageProductIds.length === 0) {
            return { ...emptyResponse, total: skip, totalPages: page > 1 ? page : 0 };
        }
        const groupsQb = this.buildBranchSummaryBaseQuery(tenantId, targetWarehouseIds, filters)
            .andWhere('batch.product_id IN (:...pageProductIds)', { pageProductIds })
            .select('batch.product_id', 'product_id')
            .addSelect('batch.uom_id', 'uom_id')
            .addSelect('MAX(product.name)', 'product_name')
            .addSelect('MAX(product.sku)', 'product_sku')
            .addSelect('MAX(product.external_sku)', 'product_external_sku')
            .addSelect('MAX(product.photo)', 'product_photo')
            .addSelect('MAX(product.sells_by_measure)', 'sells_by_measure')
            .addSelect('MAX(product.sells_by_weight)', 'sells_by_weight')
            .addSelect('MAX(product.is_special_order)', 'is_special_order')
            .addSelect('MAX(CAST(product.measure_options AS CHAR))', 'measure_options')
            .addSelect('MAX(uom.name)', 'uom_name')
            .addSelect('COALESCE(SUM(batch.available_quantity), 0)', 'total_available')
            .addSelect('COALESCE(SUM(batch.initial_quantity), 0)', 'total_initial')
            .addSelect('COUNT(batch.id)', 'total_batches')
            .groupBy('batch.product_id')
            .addGroupBy('batch.uom_id');
        const ranked = (0, product_search_rank_util_1.applyProductSearchOrder)(groupsQb, searchTerm, true);
        if (!ranked) {
            const sortBy = filters.sort_by || 'product_name';
            const sortOrder = (filters.sort_order || 'ASC');
            const sortExpression = sortBy === 'product_sku'
                ? 'MAX(product.sku)'
                : sortBy === 'total_available_quantity'
                    ? 'SUM(batch.available_quantity)'
                    : 'MAX(product.name)';
            groupsQb.orderBy(sortExpression, sortOrder);
        }
        let groups = await groupsQb.getRawMany();
        if (options?.unstockedProducts) {
            const stocked = new Set(groups.map((row) => row.product_id));
            const missing = pageProductIds.filter((id) => !stocked.has(id));
            const added = missing.length > 0 ? await this.loadUnstockedGroups(tenantId, missing) : [];
            const position = new Map(pageProductIds.map((id, index) => [id, index]));
            groups = [...groups, ...added].sort((a, b) => (position.get(a.product_id) ?? 0) - (position.get(b.product_id) ?? 0));
        }
        if (groups.length === 0) {
            return emptyResponse;
        }
        const productIds = Array.from(new Set(groups.map((row) => row.product_id)));
        const uomIds = Array.from(new Set(groups.map((row) => row.uom_id).filter(Boolean)));
        const [batchesByGroup, priceMap, productUomMap, discountsByProductId, photoMap] = await Promise.all([
            this.loadBranchSummaryBatches(tenantId, targetWarehouseIds, groups, filters.only_available),
            this.buildPriceMap(tenantId, productIds, uomIds, options?.fiscalConfigurationId ?? filters.fiscal_configuration_id ?? branch.fiscal_configuration_id ?? null, billingBranchId),
            this.buildProductUomMap(productIds, uomIds),
            this.buildDiscountsByProductMap(productIds),
            this.signPhotoMap(groups.map((row) => row.product_photo)),
        ]);
        const data = groups.map((row) => {
            const key = `${row.product_id}|${row.uom_id}`;
            const batches = batchesByGroup.get(key) ?? [];
            const warehouseIds = Array.from(new Set(batches.map((batch) => batch.warehouse_id)));
            const warehouseNames = Array.from(new Set(batches.map((batch) => batch.warehouse_name).filter(Boolean)));
            const pricingOptions = priceMap.get(key) || [];
            const suggestedPrice = pricingOptions[0] || null;
            const productUomId = productUomMap.get(key) ?? '';
            const applicableDiscounts = (discountsByProductId.get(row.product_id) ?? [])
                .filter((discount) => productUomId && (0, product_discount_util_1.isProductDiscountApplicable)(discount, productUomId))
                .map(product_discount_util_1.mapApplicableProductDiscount);
            const photoKey = row.product_photo ?? null;
            return {
                product_id: row.product_id,
                product_name: row.product_name ?? '',
                product_sku: row.product_sku ?? '',
                item_kind: product_item_kind_enum_1.ProductItemKind.Goods,
                product_photo: photoKey ? (photoMap.get(photoKey) ?? null) : null,
                uom_id: row.uom_id,
                uom_name: row.uom_name ?? '',
                warehouse_ids: warehouseIds,
                warehouse_names: warehouseNames,
                suggested_unit_price: suggestedPrice?.price ?? null,
                suggested_iva_percentage: suggestedPrice?.iva_percentage ?? null,
                suggested_ieps_percentage: suggestedPrice?.ieps_percentage ?? null,
                pricing_options: pricingOptions.map(({ is_margin_default: _marginDefault, ...option }) => option),
                product_uom_id: productUomId,
                has_applicable_discounts: applicableDiscounts.length > 0,
                applicable_discounts: applicableDiscounts,
                total_available_quantity: this.formatQty(this.parseDecimal(row.total_available)),
                total_initial_quantity: this.formatQty(this.parseDecimal(row.total_initial)),
                total_batches: this.parseIntSafe(row.total_batches),
                measure_totals: (0, inventory_measure_util_1.buildMeasureTotals)(batches),
                sells_by_measure: Number(row.sells_by_measure) === 1,
                sells_by_weight: Number(row.sells_by_weight) === 1,
                is_special_order: Number(row.is_special_order) === 1,
                measure_options: parseMeasureOptions(row.measure_options),
                batches,
            };
        });
        return {
            ...emptyResponse,
            data,
        };
    }
    async loadUnstockedGroups(tenantId, productIds) {
        return this.productRepo
            .createQueryBuilder('product')
            .innerJoin(product_uom_entity_1.ProductUoM, 'pu', 'pu.product_id = product.id AND pu.is_base = 1')
            .innerJoin(uom_catalog_entity_1.UoMCatalog, 'uom', 'uom.id = pu.uom_catalog_id')
            .where('product.tenant_id = :tenantId', { tenantId })
            .andWhere('product.id IN (:...productIds)', { productIds })
            .select('product.id', 'product_id')
            .addSelect('uom.id', 'uom_id')
            .addSelect('product.name', 'product_name')
            .addSelect('product.sku', 'product_sku')
            .addSelect('product.external_sku', 'product_external_sku')
            .addSelect('product.photo', 'product_photo')
            .addSelect('product.sells_by_measure', 'sells_by_measure')
            .addSelect('product.sells_by_weight', 'sells_by_weight')
            .addSelect('product.is_special_order', 'is_special_order')
            .addSelect('CAST(product.measure_options AS CHAR)', 'measure_options')
            .addSelect('uom.name', 'uom_name')
            .addSelect('0', 'total_available')
            .addSelect('0', 'total_initial')
            .addSelect('0', 'total_batches')
            .getRawMany();
    }
    async findBranchSummaryProductIds(tenantId, warehouseIds, filters, skip, fetchLimit, unstockedProducts) {
        if (warehouseIds.length === 0 || fetchLimit <= 0)
            return [];
        const qb = this.productRepo
            .createQueryBuilder('product')
            .select('product.id', 'id')
            .where('product.tenant_id = :tenantId', { tenantId })
            .andWhere('product.item_kind = :goodsKind', { goodsKind: product_item_kind_enum_1.ProductItemKind.Goods })
            .andWhere('product.is_active = :productActive', { productActive: true });
        if (unstockedProducts !== 'all') {
            qb.andWhere(`(EXISTS (
          SELECT 1 FROM inv_s_batches stock
          WHERE stock.product_id = product.id
            AND stock.tenant_id = :tenantId
            AND stock.warehouse_id IN (:...warehouseIds)
            ${filters.only_available ? 'AND stock.available_quantity > 0' : ''}
        )${unstockedProducts === 'freight'
                ? ` OR EXISTS (
          SELECT 1 FROM product_freight_lists freight
          WHERE freight.id = product.freight_list_id AND freight.is_active = 1
        )`
                : ''})`, { warehouseIds });
        }
        (0, product_search_rank_util_1.applyProductSearchFilter)(qb, filters.search);
        if (filters.product_id) {
            qb.andWhere('product.id = :product_id', { product_id: filters.product_id });
        }
        if (filters.product_ids) {
            qb.andWhere('product.id IN (:...onlyProductIds)', { onlyProductIds: filters.product_ids });
        }
        if (filters.category_id) {
            qb.andWhere('product.category_id = :category_id', { category_id: filters.category_id });
        }
        const ranked = (0, product_search_rank_util_1.applyProductSearchOrder)(qb, filters.search, false);
        if (!ranked) {
            qb.orderBy('product.name', 'ASC');
        }
        else if (unstockedProducts === 'all') {
            qb.addSelect(`EXISTS (
          SELECT 1 FROM inv_s_batches available
          WHERE available.product_id = product.id
            AND available.tenant_id = :tenantId
            AND available.warehouse_id IN (:...warehouseIds)
            AND available.available_quantity > 0
        )`, 'has_stock')
                .setParameter('warehouseIds', warehouseIds)
                .orderBy('CASE WHEN search_rank <= 1 THEN 0 ELSE 1 END', 'ASC')
                .addOrderBy('has_stock', 'DESC')
                .addOrderBy('search_rank', 'ASC')
                .addOrderBy('product.name', 'ASC');
        }
        const rows = await qb.offset(skip).limit(fetchLimit).getRawMany();
        return rows.map((row) => row.id);
    }
    buildBranchSummaryBaseQuery(tenantId, warehouseIds, filters) {
        const qb = this.inventoryBatchRepo
            .createQueryBuilder('batch')
            .innerJoin('batch.product', 'product')
            .leftJoin('batch.uom', 'uom')
            .where('batch.tenant_id = :tenantId', { tenantId })
            .andWhere('product.item_kind = :goodsKind', { goodsKind: product_item_kind_enum_1.ProductItemKind.Goods })
            .andWhere('product.is_active = :productActive', { productActive: true })
            .andWhere('batch.warehouse_id IN (:...warehouseIds)', { warehouseIds });
        (0, product_search_rank_util_1.applyProductSearchFilter)(qb, filters.search);
        if (filters.product_id) {
            qb.andWhere('batch.product_id = :product_id', {
                product_id: filters.product_id,
            });
        }
        if (filters.only_available) {
            qb.andWhere('batch.available_quantity > 0');
        }
        return qb;
    }
    async loadBranchSummaryBatches(tenantId, warehouseIds, groups, onlyAvailable) {
        const map = new Map();
        if (groups.length === 0)
            return map;
        const productIds = Array.from(new Set(groups.map((group) => group.product_id)));
        const uomIds = Array.from(new Set(groups.map((group) => group.uom_id).filter(Boolean)));
        if (productIds.length === 0 || uomIds.length === 0)
            return map;
        const allowedKeys = new Set(groups.map((group) => `${group.product_id}|${group.uom_id}`));
        const qb = this.inventoryBatchRepo
            .createQueryBuilder('batch')
            .leftJoin('batch.purchase_order_batch', 'po')
            .leftJoin('batch.measure_uom', 'measure_uom')
            .leftJoin('batch.warehouse', 'warehouse')
            .select('batch.id', 'batch_id')
            .addSelect('batch.product_id', 'product_id')
            .addSelect('batch.uom_id', 'uom_id')
            .addSelect('batch.warehouse_id', 'warehouse_id')
            .addSelect('warehouse.name', 'warehouse_name')
            .addSelect('batch.batch_number', 'batch_number')
            .addSelect('batch.source_tag_identifier', 'source_tag_identifier')
            .addSelect('batch.measure', 'measure')
            .addSelect('batch.measure_uom_id', 'measure_uom_id')
            .addSelect('measure_uom.name', 'measure_uom_name')
            .addSelect('batch.available_quantity', 'available_quantity')
            .addSelect('batch.initial_quantity', 'initial_quantity')
            .addSelect('po.folio', 'purchase_order_folio')
            .addSelect('batch.created_at', 'created_at')
            .where('batch.tenant_id = :tenantId', { tenantId })
            .andWhere('batch.warehouse_id IN (:...warehouseIds)', { warehouseIds })
            .andWhere('batch.product_id IN (:...productIds)', { productIds })
            .andWhere('batch.uom_id IN (:...uomIds)', { uomIds })
            .orderBy('batch.created_at', 'DESC');
        if (onlyAvailable) {
            qb.andWhere('batch.available_quantity > 0');
        }
        const rows = await qb.getRawMany();
        for (const row of rows) {
            const key = `${row.product_id}|${row.uom_id}`;
            if (!allowedKeys.has(key))
                continue;
            const list = map.get(key) ?? [];
            list.push({
                batch_id: row.batch_id,
                batch_number: row.batch_number,
                source_tag_identifier: row.source_tag_identifier ?? null,
                ...(0, inventory_measure_util_1.mapBatchMeasure)(row),
                warehouse_id: row.warehouse_id,
                warehouse_name: row.warehouse_name ?? '',
                available_quantity: this.formatQty(this.parseDecimal(row.available_quantity)),
                initial_quantity: this.formatQty(this.parseDecimal(row.initial_quantity)),
                purchase_order_folio: row.purchase_order_folio ?? null,
                created_at: row.created_at,
            });
            map.set(key, list);
        }
        return map;
    }
    async buildCostMap(productIds) {
        const byProductUom = new Map();
        const byProduct = new Map();
        if (productIds.length === 0) {
            return { byProductUom, byProduct };
        }
        const costs = await this.productVendorCostRepo
            .createQueryBuilder('pvc')
            .leftJoinAndSelect('pvc.product_uom', 'product_uom')
            .where('pvc.product_id IN (:...productIds)', { productIds })
            .getMany();
        const exact = new Map();
        const base = new Map();
        for (const row of costs) {
            const cost = this.parseDecimal(row.cost);
            if (cost <= 0)
                continue;
            const catalogId = row.product_uom?.uom_catalog_id;
            const factor = this.parseDecimal(row.product_uom?.factor) || 1;
            if (catalogId) {
                const key = `${row.product_id}|${catalogId}`;
                const list = exact.get(key) ?? [];
                list.push(cost);
                exact.set(key, list);
            }
            const baseList = base.get(row.product_id) ?? [];
            baseList.push(cost / factor);
            base.set(row.product_id, baseList);
        }
        for (const [key, values] of exact) {
            byProductUom.set(key, this.average(values));
        }
        for (const [key, values] of base) {
            byProduct.set(key, this.average(values));
        }
        return { byProductUom, byProduct };
    }
    average(values) {
        if (values.length === 0)
            return 0;
        return values.reduce((sum, value) => sum + value, 0) / values.length;
    }
    async buildPriceMap(tenantId, productIds, uomIds, fiscalConfigurationId, billingBranchId) {
        const priceMap = new Map();
        if (productIds.length === 0 || uomIds.length === 0) {
            return priceMap;
        }
        const prices = await this.productPriceRepo
            .createQueryBuilder('pp')
            .leftJoinAndSelect('pp.price_list', 'price_list')
            .leftJoinAndSelect('pp.product_uom', 'product_uom')
            .where('pp.product_id IN (:...productIds)', { productIds })
            .andWhere('product_uom.uom_catalog_id IN (:...uomIds)', { uomIds })
            .andWhere('price_list.is_active = :isActive', { isActive: true })
            .andWhere(fiscalConfigurationId
            ? '(price_list.fiscal_configuration_id IS NULL OR price_list.fiscal_configuration_id = :priceFiscalId)'
            : '1 = 1', fiscalConfigurationId ? { priceFiscalId: fiscalConfigurationId } : {})
            .andWhere(billingBranchId
            ? '(price_list.billing_branch_id IS NULL OR price_list.billing_branch_id = :priceBranchId)'
            : '1 = 1', billingBranchId ? { priceBranchId: billingBranchId } : {})
            .orderBy('price_list.created_at', 'ASC')
            .addOrderBy('pp.created_at', 'ASC')
            .getMany();
        prices.sort((a, b) => (0, price_list_order_util_1.comparePriceLists)(a.price_list, b.price_list));
        if (billingBranchId) {
            prices.sort((a, b) => Number(a.price_list?.billing_branch_id !== billingBranchId) -
                Number(b.price_list?.billing_branch_id !== billingBranchId));
        }
        const usdRate = (0, sale_price_currency_util_1.hasUsdSalePrice)(prices)
            ? await (0, sale_price_currency_util_1.loadUsdSaleRate)(this.productPriceRepo.manager, tenantId)
            : null;
        for (const price of prices) {
            const uomCatalogId = price.product_uom?.uom_catalog_id;
            if (!uomCatalogId)
                continue;
            const converted = (0, sale_price_currency_util_1.toMxnSalePrice)(price, usdRate);
            if (!converted)
                continue;
            const key = `${price.product_id}|${uomCatalogId}`;
            const options = priceMap.get(key) || [];
            options.push({
                price_list_id: price.price_list_id,
                price_list_name: price.price_list?.name ?? 'N/A',
                list_number: price.price_list?.list_number ?? null,
                is_margin_default: price.price_list?.is_margin_default === true
                    || Number(price.price_list?.is_margin_default) === 1,
                price: converted.price.toFixed(2),
                iva_percentage: Number(price.iva_percentage ?? 0).toFixed(2),
                ieps_percentage: Number(price.ieps_percentage ?? 0).toFixed(2),
                total: converted.total.toFixed(2),
                price_currency: converted.currency,
                original_price: converted.original_price != null ? String(converted.original_price) : null,
                exchange_rate: converted.exchange_rate != null ? converted.exchange_rate.toFixed(4) : null,
            });
            priceMap.set(key, options);
        }
        return priceMap;
    }
    async buildPriceUomNamesMap(productIds) {
        const map = new Map();
        if (productIds.length === 0)
            return map;
        const rows = await this.productPriceRepo
            .createQueryBuilder('pp')
            .innerJoin('pp.price_list', 'price_list')
            .innerJoin('pp.product_uom', 'product_uom')
            .innerJoin('product_uom.uom', 'uom')
            .select('pp.product_id', 'product_id')
            .addSelect('uom.name', 'uom_name')
            .where('pp.product_id IN (:...productIds)', { productIds })
            .andWhere('price_list.is_active = :isActive', { isActive: true })
            .groupBy('pp.product_id')
            .addGroupBy('uom.name')
            .getRawMany();
        for (const row of rows) {
            if (!row.uom_name)
                continue;
            const list = map.get(row.product_id) ?? [];
            list.push(String(row.uom_name));
            map.set(row.product_id, list);
        }
        return map;
    }
    async buildProductUomMap(productIds, uomCatalogIds) {
        const map = new Map();
        if (productIds.length === 0 || uomCatalogIds.length === 0) {
            return map;
        }
        const productUoms = await this.productUomRepo
            .createQueryBuilder('pu')
            .where('pu.product_id IN (:...productIds)', { productIds })
            .andWhere('pu.uom_catalog_id IN (:...uomCatalogIds)', { uomCatalogIds })
            .getMany();
        for (const productUom of productUoms) {
            map.set(`${productUom.product_id}|${productUom.uom_catalog_id}`, productUom.id);
        }
        return map;
    }
    async buildDiscountsByProductMap(productIds) {
        const map = new Map();
        if (productIds.length === 0) {
            return map;
        }
        const discounts = await this.productDiscountRepo.find({
            where: { product_id: (0, typeorm_2.In)(productIds), is_active: true },
            order: { created_at: 'ASC' },
        });
        for (const discount of discounts) {
            const current = map.get(discount.product_id) ?? [];
            current.push(discount);
            map.set(discount.product_id, current);
        }
        return map;
    }
    async findAll(tenantId, filters) {
        try {
            this.logger.debug(`Finding all batches for tenant: ${tenantId}, filters: ${JSON.stringify(filters)}`);
            await this.assertLocationHierarchy(tenantId, filters);
            return this.paginateBatches(tenantId, filters);
        }
        catch (error) {
            this.logger.error(`Error finding all batches for tenant ${tenantId}: ${error.message}`, error.stack);
            throw error;
        }
    }
    async findById(id, tenantId) {
        try {
            this.logger.debug(`Finding batch by ID: ${id} for tenant: ${tenantId}`);
            const batch = await this.inventoryBatchRepo
                .createQueryBuilder('batch')
                .where('batch.id = :id AND batch.tenant_id = :tenantId', { id, tenantId })
                .leftJoinAndSelect('batch.product', 'product')
                .leftJoinAndSelect('batch.warehouse', 'warehouse')
                .leftJoinAndSelect('batch.uom', 'uom')
                .leftJoinAndSelect('batch.measure_uom', 'measure_uom')
                .leftJoinAndSelect('batch.purchase_order_batch', 'purchase_order_batch')
                .leftJoinAndSelect('batch.purchase_order_detail', 'purchase_order_detail')
                .leftJoinAndSelect('batch.transferred_from_batch', 'transferred_from_batch');
            (0, inventory_location_filter_util_1.joinInventoryLocation)(batch);
            const found = await batch.getOne();
            if (!found) {
                this.logger.warn(`Batch not found: ${id} for tenant: ${tenantId}`);
                throw new common_1.NotFoundException(`Batch not found: ${id}`);
            }
            this.logger.log(`Successfully retrieved batch: ${id}`);
            const [transferHistory, auditHistory, movements] = await Promise.all([
                this.loadTransferHistory(found.id),
                this.loadAuditHistory(found.id),
                this.batchMovementsService.listForLoadedBatch(found),
            ]);
            const mapped = this.mapToDetailResponseDto(found, transferHistory, auditHistory, movements);
            return this.attachBatchCosting(mapped, found);
        }
        catch (error) {
            if (error instanceof common_1.NotFoundException) {
                throw error;
            }
            this.logger.error(`Error finding batch ${id} for tenant ${tenantId}: ${error.message}`, error.stack);
            throw error;
        }
    }
    async updateBatch(id, tenantId, dto) {
        const hasTag = dto.source_tag_identifier !== undefined;
        const hasMeasureValue = dto.measure !== undefined;
        const hasMeasureUom = dto.measure_uom_id !== undefined;
        if (!hasTag && !hasMeasureValue && !hasMeasureUom) {
            throw new common_1.BadRequestException('Indica el tag o la medida a actualizar');
        }
        const batch = await this.inventoryBatchRepo.findOne({
            where: { id, tenant_id: tenantId },
        });
        if (!batch) {
            throw new common_1.NotFoundException(`Batch not found: ${id}`);
        }
        if (hasTag) {
            const raw = dto.source_tag_identifier;
            const trimmed = typeof raw === 'string' ? raw.trim() : '';
            batch.source_tag_identifier = trimmed || null;
        }
        if (hasMeasureValue || hasMeasureUom) {
            if ((0, inventory_measure_util_1.formatMeasure)(batch.measure) !== null) {
                throw new common_1.BadRequestException('La medida de este lote ya está definida y no se puede cambiar');
            }
            this.assertMeasurePair(dto.measure, dto.measure_uom_id);
            await this.assertMeasureUomExists(dto.measure_uom_id, tenantId);
            batch.measure = dto.measure;
            batch.measure_uom_id = dto.measure_uom_id;
        }
        await this.inventoryBatchRepo.save(batch);
        this.logger.log(`Updated inventory batch ${id}`);
        return this.findById(id, tenantId);
    }
    async listMovements(id, tenantId) {
        return this.batchMovementsService.list(id, tenantId);
    }
    async listHolds(id, tenantId) {
        const batchRows = await this.inventoryBatchRepo.query(`SELECT available_quantity FROM inv_s_batches WHERE id = ? AND tenant_id = ?`, [id, tenantId]);
        if (!batchRows.length) {
            throw new common_1.NotFoundException('Lote no encontrado');
        }
        const rows = await this.inventoryBatchRepo.query(`SELECT so.id AS sales_order_id, so.folio AS order_number, so.general_status, DATE_FORMAT(so.expected_delivery_date, '%Y-%m-%d') AS expected_delivery_date,
              c.name AS customer_name, SUM(a.quantity_allocated) AS quantity
         FROM inv_s_sales_order_batch_allocations a
         JOIN inv_s_sales_order_details d ON d.id = a.sales_order_detail_id
         JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
         LEFT JOIN customers c ON c.id = so.customer_id
        WHERE a.inventory_batch_id = ? AND so.tenant_id = ? AND a.delivered_at IS NULL
          AND so.general_status IN (${HELD_ORDER_STATUSES.map(() => '?').join(', ')})
        GROUP BY so.id, so.folio, so.general_status, so.expected_delivery_date, c.name
        ORDER BY so.expected_delivery_date IS NULL, so.expected_delivery_date, so.folio`, [id, tenantId, ...HELD_ORDER_STATUSES]);
        const data = rows.map((row) => ({
            sales_order_id: String(row.sales_order_id),
            order_number: row.order_number ? String(row.order_number) : null,
            general_status: String(row.general_status),
            expected_delivery_date: row.expected_delivery_date ?? null,
            customer_name: row.customer_name ? String(row.customer_name) : null,
            quantity: Number(row.quantity ?? 0),
        }));
        const held = data.reduce((sum, row) => sum + row.quantity, 0);
        const available = Number(batchRows[0].available_quantity ?? 0);
        return { data, held, available, physical: available + held };
    }
    assertMeasurePair(measure, measureUomId) {
        const hasMeasure = measure !== undefined && measure !== null;
        const hasUom = Boolean(measureUomId?.trim());
        if (hasMeasure && !hasUom) {
            throw new common_1.BadRequestException('Indica la unidad del tamaño (Foot, PIES, …). No uses la unidad de la orden de compra');
        }
        if (!hasMeasure && hasUom) {
            throw new common_1.BadRequestException('Indica el tamaño (8, 12, …)');
        }
    }
    async assertMeasureUomExists(measureUomId, tenantId) {
        const uom = await this.uomCatalogRepo.findOne({
            where: { id: measureUomId, tenant_id: tenantId },
            select: ['id'],
        });
        if (!uom) {
            throw new common_1.BadRequestException('Unidad de tamaño no encontrada en el catálogo. Elige Foot, PIES u otra unidad; no uses la de la orden de compra');
        }
    }
    async findByPurchaseOrderId(poId, tenantId, filters) {
        try {
            this.logger.debug(`Finding batches for purchase order: ${poId}, tenant: ${tenantId}, filters: ${JSON.stringify(filters)}`);
            return this.paginateBatches(tenantId, filters, {
                extraWhere: (qb) => {
                    qb.andWhere('batch.purchase_order_batch_id = :poId', { poId });
                },
                applyLocation: false,
            });
        }
        catch (error) {
            this.logger.error(`Error finding batches for purchase order ${poId}, tenant ${tenantId}: ${error.message}`, error.stack);
            throw error;
        }
    }
    calculateTotalQuantity(batches) {
        try {
            if (!batches || batches.length === 0) {
                this.logger.debug('No batches provided for quantity calculation');
                return 0;
            }
            const totalQuantity = batches.reduce((sum, batch) => {
                const quantity = parseFloat(batch.quantity) || 0;
                return sum + quantity;
            }, 0);
            this.logger.debug(`Calculated total quantity: ${totalQuantity} from ${batches.length} batches`);
            return totalQuantity;
        }
        catch (error) {
            this.logger.error(`Error calculating total quantity: ${error.message}`, error.stack);
            throw error;
        }
    }
    mapToResponseDto(batch) {
        return {
            id: batch.id,
            batch_number: batch.batch_number,
            source_tag_identifier: batch.source_tag_identifier ?? null,
            ...(0, inventory_measure_util_1.mapBatchMeasure)(batch),
            warehouse_id: batch.warehouse_id,
            warehouse_name: batch.warehouse?.name,
            ...this.mapLocationFields(batch.warehouse),
            product_id: batch.product_id,
            product_name: batch.product?.name,
            product_sku: batch.product?.sku,
            uom_id: batch.uom_id,
            uom_name: batch.uom?.name,
            quantity: batch.available_quantity.toString(),
            purchase_order_batch_id: batch.purchase_order_batch_id,
            purchase_order_id: batch.purchase_order_batch_id,
            purchase_order_detail_id: batch.purchase_order_detail_id,
            purchase_order_folio: batch.purchase_order_batch?.folio,
            created_by: batch.created_by,
            created_at: batch.created_at,
        };
    }
    async paginateBatches(tenantId, filters, options) {
        const applyLocation = options?.applyLocation !== false;
        const page = filters.page || 1;
        const limit = filters.limit || 20;
        const skip = (page - 1) * limit;
        const sortBy = filters.sort_by === 'quantity' ? 'available_quantity' : (filters.sort_by || 'created_at');
        const sortOrder = (filters.sort_order || 'DESC');
        const countQb = this.createBatchesQuery(tenantId, filters, {
            hydrate: false,
            applyLocation,
            extraWhere: options?.extraWhere,
        });
        const dataQb = this.createBatchesQuery(tenantId, filters, {
            hydrate: true,
            applyLocation,
            extraWhere: options?.extraWhere,
        });
        dataQb.orderBy(`batch.${sortBy}`, sortOrder).skip(skip).take(limit);
        const [total, data] = await Promise.all([countQb.getCount(), dataQb.getMany()]);
        const totalPages = Math.ceil(total / limit);
        this.logger.log(`Successfully retrieved ${data.length} batches out of ${total} total for tenant: ${tenantId}`);
        return {
            data: data.map((batch) => this.mapToResponseDto(batch)),
            total,
            page,
            limit,
            totalPages,
        };
    }
    createBatchesQuery(tenantId, filters, options) {
        const qb = this.inventoryBatchRepo
            .createQueryBuilder('batch')
            .where('batch.tenant_id = :tenantId', { tenantId });
        if (options.hydrate) {
            this.hydrateBatchListJoins(qb);
        }
        else {
            if (filters.search) {
                qb.leftJoin('batch.product', 'product');
            }
            if (options.applyLocation && (filters.fiscal_configuration_id || filters.billing_branch_id)) {
                qb.leftJoin('batch.warehouse', 'warehouse');
                if (filters.fiscal_configuration_id) {
                    qb.leftJoin('warehouse.billing_branch', 'billing_branch');
                }
            }
        }
        options.extraWhere?.(qb);
        this.applyBatchFieldFilters(qb, filters, { applyLocation: options.applyLocation });
        return qb;
    }
    hydrateBatchListJoins(qb) {
        qb.leftJoin('batch.product', 'product')
            .addSelect(['product.id', 'product.name', 'product.sku'])
            .leftJoin('batch.warehouse', 'warehouse')
            .addSelect(['warehouse.id', 'warehouse.name', 'warehouse.billing_branch_id'])
            .leftJoin('warehouse.billing_branch', 'billing_branch')
            .addSelect([
            'billing_branch.id',
            'billing_branch.code',
            'billing_branch.fiscal_configuration_id',
        ])
            .leftJoin('billing_branch.fiscal_configuration', 'fiscal_configuration')
            .addSelect(['fiscal_configuration.id', 'fiscal_configuration.razon_social'])
            .leftJoin('batch.uom', 'uom')
            .addSelect(['uom.id', 'uom.name'])
            .leftJoin('batch.measure_uom', 'measure_uom')
            .addSelect(['measure_uom.id', 'measure_uom.name'])
            .leftJoin('batch.purchase_order_batch', 'purchase_order_batch')
            .addSelect(['purchase_order_batch.id', 'purchase_order_batch.folio']);
    }
    applyBatchFieldFilters(qb, filters, options) {
        if (options.applyLocation) {
            (0, inventory_location_filter_util_1.applyInventoryLocationFilters)(qb, filters);
        }
        else if (filters.warehouse_id) {
            qb.andWhere('batch.warehouse_id = :warehouse_id', {
                warehouse_id: filters.warehouse_id,
            });
        }
        if (filters.search && !(0, product_search_rank_util_1.applyExactProductCodeFilter)(qb, filters.search)) {
            qb.andWhere('(LOWER(batch.batch_number) LIKE LOWER(:search) OR LOWER(product.name) LIKE LOWER(:search) OR LOWER(product.sku) LIKE LOWER(:search))', { search: `%${filters.search}%` });
        }
        if (filters.batch_number) {
            qb.andWhere('LOWER(batch.batch_number) LIKE LOWER(:batch_number)', {
                batch_number: `%${filters.batch_number}%`,
            });
        }
        if (filters.product_id) {
            qb.andWhere('batch.product_id = :product_id', {
                product_id: filters.product_id,
            });
        }
        if (filters.purchase_order_batch_id) {
            qb.andWhere('batch.purchase_order_batch_id = :purchase_order_batch_id', {
                purchase_order_batch_id: filters.purchase_order_batch_id,
            });
        }
        if (filters.purchase_order_id) {
            qb.andWhere('batch.purchase_order_batch_id = :purchase_order_id', {
                purchase_order_id: filters.purchase_order_id,
            });
        }
        if (filters.created_from) {
            qb.andWhere('batch.created_at >= :created_from', {
                created_from: new Date(filters.created_from),
            });
        }
        if (filters.created_to) {
            qb.andWhere('batch.created_at <= :created_to', {
                created_to: new Date(filters.created_to),
            });
        }
    }
    async getInventorySummary(tenantId, filters) {
        try {
            this.logger.debug(`Getting inventory summary for tenant: ${tenantId}`);
            await this.assertLocationHierarchy(tenantId, filters);
            const page = filters.page || 1;
            const limit = filters.limit || 20;
            const skip = (page - 1) * limit;
            const sortOrder = (filters.sort_order || 'ASC');
            const sortBy = filters.sort_by || 'product_name';
            const sortExpression = sortBy === 'product_sku'
                ? 'MAX(product.sku)'
                : sortBy === 'warehouse_name'
                    ? 'MAX(warehouse.name)'
                    : sortBy === 'total_available_quantity'
                        ? 'SUM(batch.available_quantity)'
                        : 'MAX(product.name)';
            const countQb = this.buildSummaryBaseQuery(tenantId, filters);
            const groupsQb = this.buildSummaryBaseQuery(tenantId, filters)
                .select('batch.product_id', 'product_id')
                .addSelect('batch.warehouse_id', 'warehouse_id')
                .addSelect('MAX(product.name)', 'product_name')
                .addSelect('MAX(product.sku)', 'product_sku')
                .addSelect('MAX(product.photo)', 'product_photo')
                .addSelect('MAX(warehouse.name)', 'warehouse_name')
                .addSelect('MAX(billing_branch.fiscal_configuration_id)', 'fiscal_configuration_id')
                .addSelect('MAX(fiscal_configuration.razon_social)', 'razon_social')
                .addSelect('MAX(warehouse.billing_branch_id)', 'billing_branch_id')
                .addSelect('MAX(billing_branch.code)', 'sucursal')
                .addSelect('MAX(batch.uom_id)', 'uom_id')
                .addSelect('MAX(uom.name)', 'uom_name')
                .addSelect('COALESCE(SUM(batch.available_quantity), 0)', 'total_available')
                .addSelect('COALESCE(SUM(batch.initial_quantity), 0)', 'total_initial')
                .groupBy('batch.product_id')
                .addGroupBy('batch.warehouse_id')
                .orderBy(sortExpression, sortOrder)
                .offset(skip)
                .limit(limit);
            const [totalRow, groups] = await Promise.all([
                countQb
                    .select("COUNT(DISTINCT CONCAT(batch.product_id, '|', batch.warehouse_id))", 'total')
                    .getRawOne(),
                groupsQb.getRawMany(),
            ]);
            const total = this.parseIntSafe(totalRow?.total);
            if (groups.length === 0) {
                return { data: [], total, page, limit, totalPages: Math.ceil(total / limit) || 0 };
            }
            const batchesByGroup = await this.loadSummaryBatches(tenantId, groups);
            const productIds = Array.from(new Set(groups.map((row) => row.product_id)));
            const uomIds = Array.from(new Set(groups.map((row) => row.uom_id).filter(Boolean)));
            const [priceMap, photoMap, configLines] = await Promise.all([
                this.buildPriceMap(tenantId, productIds, uomIds, filters.fiscal_configuration_id ?? null),
                this.signPhotoMap(groups.map((row) => row.product_photo)),
                this.loadMarginConfigLines(productIds),
            ]);
            const unpricedIds = Array.from(new Set(groups
                .filter((row) => !(priceMap.get(`${row.product_id}|${row.uom_id}`) || []).length)
                .map((row) => row.product_id)));
            const priceUomNames = await this.buildPriceUomNamesMap(unpricedIds);
            const data = groups.map((row) => {
                const key = `${row.product_id}|${row.warehouse_id}`;
                const stocked = (batchesByGroup.get(key) ?? []).filter((batch) => this.hasAvailableStock(batch.available_quantity));
                const pricingOptions = priceMap.get(`${row.product_id}|${row.uom_id}`) || [];
                const suggestedPrice = (0, inventory_margin_util_1.pickMarginPriceOption)(pricingOptions);
                const photoKey = row.product_photo ?? null;
                const otherPriceUoms = suggestedPrice ? [] : (priceUomNames.get(row.product_id) ?? []);
                const priceInput = {
                    amount: suggestedPrice ? this.parseDecimal(suggestedPrice.price) : null,
                    listName: suggestedPrice?.price_list_name ?? null,
                    priceUomNames: otherPriceUoms,
                    lotUomName: row.uom_name ?? null,
                };
                const lines = configLines.byProductUom.get(`${row.product_id}|${row.uom_id}`) ?? [];
                const pricedBatches = stocked.map((batch) => {
                    const resolved = (0, inventory_margin_util_1.resolveLotMargin)(batch.cost_input, lines, priceInput);
                    const { cost_input: _costInput, ...publicBatch } = batch;
                    return {
                        batch: { ...publicBatch, margin: resolved.margin },
                        ref: {
                            label: publicBatch.batch_number,
                            detail: batch.cost_input?.folio || publicBatch.source_tag_identifier || 'Sin compra',
                            margin: resolved.margin,
                        },
                    };
                });
                const batches = pricedBatches.map((item) => item.batch);
                const margin = (0, inventory_margin_util_1.explainLotAverage)(pricedBatches.map((item) => item.ref), priceInput, lines, 'Promedio de los lotes con existencia en este almacén.').margin;
                return {
                    product_id: row.product_id,
                    product_name: row.product_name ?? '',
                    product_sku: row.product_sku ?? '',
                    product_photo: photoKey ? (photoMap.get(photoKey) ?? null) : null,
                    warehouse_id: row.warehouse_id,
                    warehouse_name: row.warehouse_name ?? '',
                    fiscal_configuration_id: row.fiscal_configuration_id ?? null,
                    razon_social: row.razon_social ?? null,
                    billing_branch_id: row.billing_branch_id ?? null,
                    sucursal: row.sucursal ?? null,
                    uom_id: row.uom_id,
                    uom_name: row.uom_name ?? '',
                    suggested_unit_price: suggestedPrice?.price ?? null,
                    price_uom_names: otherPriceUoms,
                    suggested_iva_percentage: suggestedPrice?.iva_percentage ?? null,
                    suggested_ieps_percentage: suggestedPrice?.ieps_percentage ?? null,
                    pricing_options: pricingOptions.map(({ is_margin_default: _marginDefault, ...option }) => option),
                    total_available_quantity: this.formatQty(this.parseDecimal(row.total_available)),
                    total_initial_quantity: this.formatQty(this.parseDecimal(row.total_initial)),
                    total_batches: batches.length,
                    measure_totals: (0, inventory_measure_util_1.buildMeasureTotals)(batches),
                    batches,
                    margin,
                };
            });
            this.logger.log(`Inventory summary: ${data.length} products out of ${total} total`);
            return {
                data,
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 0,
            };
        }
        catch (error) {
            this.logger.error(`Error getting inventory summary for tenant ${tenantId}: ${error.message}`, error.stack);
            throw error;
        }
    }
    buildSummaryBaseQuery(tenantId, filters) {
        const qb = this.inventoryBatchRepo
            .createQueryBuilder('batch')
            .innerJoin('batch.product', 'product')
            .innerJoin('batch.warehouse', 'warehouse')
            .leftJoin('warehouse.billing_branch', 'billing_branch')
            .leftJoin('billing_branch.fiscal_configuration', 'fiscal_configuration')
            .leftJoin('batch.uom', 'uom')
            .leftJoin('batch.measure_uom', 'measure_uom')
            .where('batch.tenant_id = :tenantId', { tenantId })
            .andWhere('product.item_kind = :goodsKind', { goodsKind: product_item_kind_enum_1.ProductItemKind.Goods })
            .andWhere('product.is_active = :productActive', { productActive: true });
        (0, inventory_location_filter_util_1.applyInventoryLocationFilters)(qb, filters);
        if (filters.search && !(0, product_search_rank_util_1.applyExactProductCodeFilter)(qb, filters.search)) {
            qb.andWhere('(LOWER(product.name) LIKE LOWER(:search) OR LOWER(product.sku) LIKE LOWER(:search))', { search: `%${filters.search}%` });
        }
        if (filters.product_id) {
            qb.andWhere('batch.product_id = :product_id', {
                product_id: filters.product_id,
            });
        }
        if (filters.only_available) {
            qb.andWhere('batch.available_quantity > 0');
        }
        return qb;
    }
    async loadSummaryBatches(tenantId, groups) {
        const qb = this.inventoryBatchRepo
            .createQueryBuilder('batch')
            .leftJoin('batch.purchase_order_batch', 'po')
            .leftJoin('batch.purchase_order_detail', 'pod')
            .leftJoin('batch.measure_uom', 'measure_uom')
            .select('batch.id', 'batch_id')
            .addSelect('batch.product_id', 'product_id')
            .addSelect('batch.warehouse_id', 'warehouse_id')
            .addSelect('batch.batch_number', 'batch_number')
            .addSelect('batch.source_tag_identifier', 'source_tag_identifier')
            .addSelect('batch.measure', 'measure')
            .addSelect('batch.measure_uom_id', 'measure_uom_id')
            .addSelect('measure_uom.name', 'measure_uom_name')
            .addSelect('batch.available_quantity', 'available_quantity')
            .addSelect('batch.initial_quantity', 'initial_quantity')
            .addSelect('batch.purchase_order_batch_id', 'purchase_order_batch_id')
            .addSelect('batch.purchase_order_detail_id', 'purchase_order_detail_id')
            .addSelect('po.folio', 'purchase_order_folio')
            .addSelect('po.payment_currency', 'payment_currency')
            .addSelect('po.customs_exchange_rate', 'customs_exchange_rate')
            .addSelect('pod.unit_total', 'unit_total')
            .addSelect('pod.received_original_unit_total', 'received_original_unit_total')
            .addSelect('pod.real_unit_cost_mxn', 'real_unit_cost_mxn')
            .addSelect('pod.received_original_quantity', 'received_original_quantity')
            .addSelect('pod.received_converted_quantity', 'received_converted_quantity')
            .addSelect('batch.created_at', 'created_at')
            .where('batch.tenant_id = :tenantId', { tenantId })
            .andWhere(new typeorm_2.Brackets((sub) => {
            groups.forEach((group, index) => {
                sub.orWhere(`(batch.product_id = :pid${index} AND batch.warehouse_id = :wid${index})`, {
                    [`pid${index}`]: group.product_id,
                    [`wid${index}`]: group.warehouse_id,
                });
            });
        }))
            .andWhere('batch.available_quantity > 0')
            .orderBy('batch.available_quantity', 'DESC')
            .addOrderBy('batch.batch_number', 'ASC');
        const rows = await qb.getRawMany();
        const map = new Map();
        for (const row of rows) {
            const key = `${row.product_id}|${row.warehouse_id}`;
            const list = map.get(key) ?? [];
            list.push({
                batch_id: row.batch_id,
                batch_number: row.batch_number,
                source_tag_identifier: row.source_tag_identifier ?? null,
                ...(0, inventory_measure_util_1.mapBatchMeasure)(row),
                available_quantity: this.formatQty(this.parseDecimal(row.available_quantity)),
                initial_quantity: this.formatQty(this.parseDecimal(row.initial_quantity)),
                purchase_order_folio: row.purchase_order_folio ?? null,
                created_at: row.created_at,
                cost_input: this.marginPurchaseFromRaw(row),
            });
            map.set(key, list);
        }
        return map;
    }
    async signPhotoMap(keys) {
        const unique = [...new Set(keys.filter((key) => !!key))];
        const entries = await Promise.all(unique.map(async (key) => [key, await this.getSignedPhotoUrl(key)]));
        return new Map(entries);
    }
    async loadTransferHistory(batchId) {
        const lines = await this.transferLineRepo
            .createQueryBuilder('line')
            .leftJoinAndSelect('line.inventory_transfer', 'transfer')
            .leftJoinAndSelect('line.source_inventory_batch', 'source_batch')
            .leftJoinAndSelect('line.destination_inventory_batch', 'dest_batch')
            .leftJoinAndSelect('transfer.source_warehouse', 'source_wh')
            .leftJoinAndSelect('transfer.destination_warehouse', 'dest_wh')
            .where('line.source_inventory_batch_id = :batchId', { batchId })
            .orWhere('line.destination_inventory_batch_id = :batchId', { batchId })
            .orderBy('line.created_at', 'DESC')
            .getMany();
        return lines.map((line) => {
            const isOut = line.source_inventory_batch_id === batchId;
            return {
                transfer_id: line.inventory_transfer_id,
                transfer_folio: line.inventory_transfer?.folio ?? '',
                direction: isOut ? 'out' : 'in',
                quantity: parseFloat(line.quantity?.toString() ?? '0').toFixed(3),
                related_batch_id: isOut
                    ? line.destination_inventory_batch_id
                    : line.source_inventory_batch_id,
                related_batch_number: isOut
                    ? line.destination_inventory_batch?.batch_number ?? null
                    : line.source_inventory_batch?.batch_number ?? null,
                warehouse_name: isOut
                    ? line.inventory_transfer?.destination_warehouse?.name ?? null
                    : line.inventory_transfer?.source_warehouse?.name ?? null,
                status: line.inventory_transfer?.status ?? '',
                source_billing_branch_id: line.inventory_transfer?.source_warehouse?.billing_branch_id ?? null,
                destination_billing_branch_id: line.inventory_transfer?.destination_warehouse?.billing_branch_id ?? null,
                created_at: line.created_at,
            };
        });
    }
    async loadAuditHistory(batchId) {
        const lines = await this.auditLineRepo
            .createQueryBuilder('line')
            .leftJoinAndSelect('line.inventory_audit', 'audit')
            .leftJoinAndSelect('audit.authorized_by_user', 'authorized_by_user')
            .leftJoinAndSelect('line.counted_by_user', 'counted_by_user')
            .where('line.inventory_batch_id = :batchId', { batchId })
            .andWhere('audit.status = :status', { status: inventory_audit_status_enum_1.InventoryAuditStatus.POSTED })
            .orderBy('audit.authorized_at', 'DESC')
            .getMany();
        return lines.map((line) => ({
            audit_id: line.inventory_audit_id,
            audit_folio: line.inventory_audit?.folio ?? '',
            system_quantity: parseFloat(line.system_quantity?.toString() ?? '0').toFixed(3),
            counted_quantity: line.counted_quantity === null || line.counted_quantity === undefined
                ? null
                : parseFloat(line.counted_quantity.toString()).toFixed(3),
            variance: line.variance === null || line.variance === undefined
                ? null
                : parseFloat(line.variance.toString()).toFixed(3),
            quantity_before_post: line.quantity_before_post === null || line.quantity_before_post === undefined
                ? null
                : parseFloat(line.quantity_before_post.toString()).toFixed(3),
            quantity_after_post: line.quantity_after_post === null || line.quantity_after_post === undefined
                ? null
                : parseFloat(line.quantity_after_post.toString()).toFixed(3),
            reason: line.reason,
            counted_by_name: [line.counted_by_user?.first_name, line.counted_by_user?.last_name]
                .filter(Boolean)
                .join(' ')
                .trim() || null,
            authorized_by_name: [
                line.inventory_audit?.authorized_by_user?.first_name,
                line.inventory_audit?.authorized_by_user?.last_name,
            ]
                .filter(Boolean)
                .join(' ')
                .trim() || null,
            authorized_at: line.inventory_audit?.authorized_at ?? null,
        }));
    }
    mapToDetailResponseDto(batch, transferHistory = [], auditHistory = [], movements = []) {
        const initial = parseFloat(batch.initial_quantity?.toString() ?? '0');
        const available = parseFloat(batch.available_quantity?.toString() ?? '0');
        const consumed = parseFloat((initial - available).toFixed(3));
        const availabilityPct = initial > 0 ? Math.round((available / initial) * 100) : 100;
        const transfersOut = transferHistory.filter((t) => t.direction === 'out');
        const transfersIn = transferHistory.filter((t) => t.direction === 'in');
        const sales = movements.filter((item) => item.type === inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.STOCK_SOLD);
        const adjustments = movements.filter((item) => item.type === inventory_batch_movements_1.INVENTORY_BATCH_MOVEMENT_TYPES.INVENTORY_ADJUSTED);
        const totalOut = movements
            .filter((item) => item.direction === 'out')
            .reduce((sum, item) => sum + parseFloat(item.quantity ?? '0'), 0);
        const totalIn = movements
            .filter((item) => item.direction === 'in')
            .reduce((sum, item) => sum + parseFloat(item.quantity ?? '0'), 0);
        const vendorInvoiceNumbers = (0, purchase_order_vendor_invoice_util_1.parseStoredVendorInvoiceNumbers)(batch.purchase_order_batch?.vendor_invoice_numbers, batch.purchase_order_batch?.vendor_invoice_number);
        const pedimentoNumbers = this.resolvePedimentoNumbers(batch);
        return {
            id: batch.id,
            batch_number: batch.batch_number,
            source_tag_identifier: batch.source_tag_identifier ?? null,
            ...(0, inventory_measure_util_1.mapBatchMeasure)(batch),
            product_id: batch.product_id,
            product_name: batch.product?.name ?? null,
            product_sku: batch.product?.sku ?? null,
            warehouse_id: batch.warehouse_id,
            warehouse_name: batch.warehouse?.name ?? null,
            ...this.mapLocationFields(batch.warehouse),
            purchase_order_id: batch.purchase_order_batch_id ?? null,
            purchase_order_batch_id: batch.purchase_order_batch_id ?? null,
            purchase_order_detail_id: batch.purchase_order_detail_id ?? null,
            purchase_order_folio: batch.purchase_order_batch?.folio ?? null,
            pedimento_number: (0, pedimento_number_util_1.formatPedimentoForDisplay)(batch.purchase_order_batch?.pedimento_number) ||
                (0, pedimento_number_util_1.formatPedimentoForDisplay)(batch.pedimento_number) ||
                pedimentoNumbers[0] ||
                null,
            pedimento_numbers: pedimentoNumbers,
            vendor_invoice_number: vendorInvoiceNumbers[0] ?? null,
            vendor_invoice_numbers: vendorInvoiceNumbers,
            payment_currency: batch.purchase_order_batch?.payment_currency ??
                (this.batchOwnCost(batch) != null ? 'MXN' : null),
            unit_cost: this.unitCostFromPurchaseLine(batch.purchase_order_detail) ?? this.batchOwnCost(batch),
            real_unit_cost_usd: this.optionalMoney(batch.purchase_order_detail?.real_unit_cost_usd),
            real_unit_cost_mxn: this.optionalMoney(batch.purchase_order_detail?.real_unit_cost_mxn),
            customs_exchange_rate: this.optionalMoney(batch.purchase_order_batch?.customs_exchange_rate),
            suggested_unit_price: null,
            suggested_price_currency: null,
            suggested_price_original_currency: null,
            suggested_price_original: null,
            suggested_price_exchange_rate: null,
            uom_id: batch.uom_id,
            uom_name: batch.uom?.name ?? null,
            initial_quantity: initial.toFixed(3),
            available_quantity: available.toFixed(3),
            quantity_consumed: consumed.toFixed(3),
            availability_percentage: availabilityPct,
            created_by: batch.created_by,
            created_at: batch.created_at,
            transferred_from_batch_id: batch.transferred_from_batch_id ?? null,
            transferred_from_batch_number: batch.transferred_from_batch?.batch_number ?? null,
            transfer_history: transferHistory,
            audit_history: auditHistory,
            movements,
            movements_count: movements.length,
            can_edit_tag: true,
            can_edit_measure: (0, inventory_measure_util_1.formatMeasure)(batch.measure) === null,
            can_transfer: available > 0,
            movement_summary: {
                total_movements: movements.length,
                total_out: parseFloat(totalOut.toFixed(3)),
                total_in: parseFloat(totalIn.toFixed(3)),
                by_type: {
                    orders: sales.length,
                    transfers_out: transfersOut.length,
                    transfers_in: transfersIn.length,
                    adjustments: adjustments.length || auditHistory.length,
                },
            },
        };
    }
    resolvePedimentoNumbers(batch) {
        const fromPurchaseOrder = (0, pedimento_number_util_1.formatPedimentoForDisplay)(batch.purchase_order_batch?.pedimento_number);
        if (fromPurchaseOrder) {
            return [fromPurchaseOrder];
        }
        const fromEntries = (batch.pedimento_entries ?? [])
            .map((entry) => (0, pedimento_number_util_1.formatPedimentoForDisplay)(entry?.number) ?? '')
            .filter((number) => number.length > 0);
        const unique = [];
        for (const number of fromEntries) {
            if (!unique.includes(number)) {
                unique.push(number);
            }
        }
        if (unique.length) {
            return unique;
        }
        const own = (0, pedimento_number_util_1.formatPedimentoForDisplay)(batch.pedimento_number);
        return own ? [own] : [];
    }
    optionalMoney(value) {
        if (value === undefined || value === null || value === '') {
            return null;
        }
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    }
    batchOwnCost(batch) {
        if (batch.purchase_order_detail_id) {
            return null;
        }
        return this.optionalMoney(batch.unit_cost_mxn);
    }
    unitCostFromPurchaseLine(line) {
        if (!line) {
            return null;
        }
        const received = this.optionalMoney(line.received_original_unit_total);
        if (received != null) {
            return received;
        }
        return this.optionalMoney(line.unit_total);
    }
    async attachBatchCosting(dto, batch) {
        const priceInput = await this.marginPriceFor(batch.tenant_id, batch.product_id, batch.uom_id, dto.uom_name ?? null);
        const lines = batch.product_id
            ? (await this.loadMarginConfigLines([batch.product_id])).byProductUom.get(`${batch.product_id}|${batch.uom_id}`) ?? []
            : [];
        const explanation = (0, inventory_margin_util_1.resolveLotMargin)(this.purchaseInputFromBatch(batch), lines, priceInput).explanation;
        return {
            ...dto,
            suggested_unit_price: priceInput.amount,
            suggested_price_currency: priceInput.amount != null ? 'MXN' : null,
            suggested_price_original_currency: priceInput.conversion?.currency ?? null,
            suggested_price_original: priceInput.conversion?.amount ?? null,
            suggested_price_exchange_rate: priceInput.conversion?.exchangeRate ?? null,
            price_uom_names: priceInput.priceUomNames ?? [],
            margin_detail: explanation,
        };
    }
    async getProductMargin(tenantId, productId) {
        const product = await this.productRepo.findOne({
            where: { id: productId, tenant_id: tenantId },
        });
        if (!product) {
            throw new common_1.NotFoundException('Producto no encontrado');
        }
        if (product.item_kind !== product_item_kind_enum_1.ProductItemKind.Goods) {
            return {
                product_id: product.id,
                product_name: product.name ?? '',
                product_sku: product.sku ?? '',
                uoms: [],
                empty_reason: 'Los servicios no tienen margen de inventario.',
            };
        }
        const rows = await this.inventoryBatchRepo
            .createQueryBuilder('batch')
            .leftJoin('batch.purchase_order_batch', 'po')
            .leftJoin('batch.purchase_order_detail', 'pod')
            .leftJoin('batch.uom', 'uom')
            .leftJoin('batch.warehouse', 'warehouse')
            .select('batch.id', 'batch_id')
            .addSelect('batch.batch_number', 'batch_number')
            .addSelect('batch.uom_id', 'uom_id')
            .addSelect('uom.name', 'uom_name')
            .addSelect('warehouse.name', 'warehouse_name')
            .addSelect('batch.source_tag_identifier', 'source_tag_identifier')
            .addSelect('batch.purchase_order_batch_id', 'purchase_order_batch_id')
            .addSelect('batch.purchase_order_detail_id', 'purchase_order_detail_id')
            .addSelect('po.folio', 'purchase_order_folio')
            .addSelect('po.payment_currency', 'payment_currency')
            .addSelect('po.customs_exchange_rate', 'customs_exchange_rate')
            .addSelect('pod.unit_total', 'unit_total')
            .addSelect('pod.received_original_unit_total', 'received_original_unit_total')
            .addSelect('pod.real_unit_cost_mxn', 'real_unit_cost_mxn')
            .addSelect('pod.received_original_quantity', 'received_original_quantity')
            .addSelect('pod.received_converted_quantity', 'received_converted_quantity')
            .where('batch.tenant_id = :tenantId', { tenantId })
            .andWhere('batch.product_id = :productId', { productId })
            .andWhere('batch.available_quantity > 0')
            .orderBy('uom.name', 'ASC')
            .addOrderBy('batch.batch_number', 'ASC')
            .getRawMany();
        const productUoms = await this.productUomRepo.find({
            where: { product_id: productId },
            relations: ['uom'],
        });
        const uomNames = new Map();
        for (const productUom of productUoms) {
            if (productUom.uom_catalog_id) {
                uomNames.set(productUom.uom_catalog_id, productUom.uom?.name ?? '');
            }
        }
        for (const row of rows) {
            if (row.uom_id && !uomNames.has(row.uom_id)) {
                uomNames.set(row.uom_id, row.uom_name ?? '');
            }
        }
        const uomIds = Array.from(uomNames.keys());
        const [priceMap, configLines] = await Promise.all([
            this.buildPriceMap(tenantId, [productId], uomIds),
            this.loadMarginConfigLines([productId]),
        ]);
        const rowsByUom = new Map();
        for (const row of rows) {
            const list = rowsByUom.get(row.uom_id) ?? [];
            list.push(row);
            rowsByUom.set(row.uom_id, list);
        }
        const stockedUomIds = uomIds.filter((uomId) => (rowsByUom.get(uomId)?.length ?? 0) > 0);
        const visibleUomIds = stockedUomIds.length
            ? stockedUomIds
            : uomIds.filter((uomId) => {
                const lines = configLines.byProductUom.get(`${productId}|${uomId}`) ?? [];
                return lines.length > 0 || !!priceMap.get(`${productId}|${uomId}`)?.[0];
            });
        const uoms = visibleUomIds
            .map((uomId) => {
            const uomName = uomNames.get(uomId) || 'Unidad';
            const stocked = rowsByUom.get(uomId) ?? [];
            const lines = configLines.byProductUom.get(`${productId}|${uomId}`) ?? [];
            const suggested = (0, inventory_margin_util_1.pickMarginPriceOption)(priceMap.get(`${productId}|${uomId}`));
            const priceInput = {
                amount: suggested ? this.parseDecimal(suggested.price) : null,
                listName: suggested?.price_list_name ?? null,
            };
            const marginDetail = stocked.length
                ? (0, inventory_margin_util_1.explainLotAverage)(stocked.map((row) => {
                    const resolved = (0, inventory_margin_util_1.resolveLotMargin)(this.marginPurchaseFromRaw(row), lines, priceInput);
                    const folio = row.purchase_order_folio?.trim();
                    const place = [folio || row.source_tag_identifier || 'Sin compra', row.warehouse_name]
                        .filter(Boolean)
                        .join(' · ');
                    return {
                        label: row.batch_number,
                        detail: place || null,
                        margin: resolved.margin,
                    };
                }), priceInput, lines, 'Promedio de los lotes con existencia de este producto.')
                : (0, inventory_margin_util_1.explainConfigurationOnly)(lines, priceInput, uomName);
            return {
                uom_id: uomId,
                uom_name: uomName,
                margin_detail: marginDetail,
            };
        })
            .sort((left, right) => left.uom_name.localeCompare(right.uom_name, 'es'));
        return {
            product_id: product.id,
            product_name: product.name ?? '',
            product_sku: product.sku ?? '',
            uoms,
            empty_reason: uoms.length
                ? null
                : 'No hay lotes con existencia ni costo configurado para calcular el margen.',
        };
    }
    async marginPriceFor(tenantId, productId, uomId, lotUomName = null) {
        if (!productId || !uomId) {
            return { amount: null, listName: null };
        }
        const suggested = (0, inventory_margin_util_1.pickMarginPriceOption)((await this.buildPriceMap(tenantId, [productId], [uomId])).get(`${productId}|${uomId}`));
        if (!suggested) {
            const other = (await this.buildPriceUomNamesMap([productId])).get(productId) ?? [];
            return { amount: null, listName: null, priceUomNames: other, lotUomName };
        }
        return {
            amount: this.parseDecimal(suggested.price),
            listName: suggested.price_list_name ?? null,
            conversion: suggested.price_currency === 'USD' && suggested.original_price != null && suggested.exchange_rate != null
                ? {
                    currency: 'USD',
                    amount: this.parseDecimal(suggested.original_price),
                    exchangeRate: this.parseDecimal(suggested.exchange_rate),
                }
                : null,
        };
    }
    purchaseInputFromBatch(batch) {
        return this.marginPurchaseFromRaw({
            purchase_order_batch_id: batch.purchase_order_batch_id,
            purchase_order_detail_id: batch.purchase_order_detail_id,
            purchase_order_folio: batch.purchase_order_batch?.folio ?? null,
            payment_currency: batch.purchase_order_batch?.payment_currency ?? null,
            unit_total: batch.purchase_order_detail?.unit_total,
            received_original_unit_total: batch.purchase_order_detail?.received_original_unit_total,
            real_unit_cost_mxn: batch.purchase_order_detail?.real_unit_cost_mxn,
            received_original_quantity: batch.purchase_order_detail?.received_original_quantity,
            received_converted_quantity: batch.purchase_order_detail?.received_converted_quantity,
            customs_exchange_rate: batch.purchase_order_batch?.customs_exchange_rate,
        });
    }
    marginPurchaseFromRaw(row) {
        if (!row.purchase_order_batch_id && !row.purchase_order_detail_id) {
            return null;
        }
        const received = this.optionalMoney(row.received_original_unit_total);
        return {
            hasPurchase: true,
            folio: row.purchase_order_folio ?? null,
            currency: row.payment_currency ?? null,
            vendorUnitCost: received ?? this.optionalMoney(row.unit_total),
            realUnitCostMxn: this.optionalMoney(row.real_unit_cost_mxn),
            originalQuantity: this.optionalMoney(row.received_original_quantity),
            convertedQuantity: this.optionalMoney(row.received_converted_quantity),
            customsExchangeRate: this.optionalMoney(row.customs_exchange_rate),
        };
    }
    async loadMarginConfigLines(productIds) {
        const byProductUom = new Map();
        if (productIds.length === 0) {
            return { byProductUom };
        }
        const costs = await this.productVendorCostRepo
            .createQueryBuilder('pvc')
            .leftJoinAndSelect('pvc.product_uom', 'product_uom')
            .leftJoinAndSelect('product_uom.uom', 'uom')
            .leftJoinAndSelect('pvc.vendor', 'vendor')
            .where('pvc.product_id IN (:...productIds)', { productIds })
            .getMany();
        for (const row of costs) {
            const catalogId = row.product_uom?.uom_catalog_id;
            if (!catalogId)
                continue;
            const line = {
                vendorName: row.vendor?.company_name || row.vendor?.name || 'Proveedor',
                uomName: row.product_uom?.uom?.name ?? '',
                cost: this.parseDecimal(row.cost),
                currency: row.currency || 'MXN',
            };
            const key = `${row.product_id}|${catalogId}`;
            const list = byProductUom.get(key) ?? [];
            list.push(line);
            byProductUom.set(key, list);
        }
        return { byProductUom };
    }
};
exports.InventoryService = InventoryService;
exports.InventoryService = InventoryService = InventoryService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(inventory_batch_entity_1.InventoryBatch)),
    __param(1, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(2, (0, typeorm_1.InjectRepository)(inventory_transfer_line_entity_1.InventoryTransferLine)),
    __param(3, (0, typeorm_1.InjectRepository)(inventory_audit_line_entity_1.InventoryAuditLine)),
    __param(4, (0, typeorm_1.InjectRepository)(product_price_entity_1.ProductPrice)),
    __param(5, (0, typeorm_1.InjectRepository)(product_discount_entity_1.ProductDiscount)),
    __param(6, (0, typeorm_1.InjectRepository)(product_uom_entity_1.ProductUoM)),
    __param(7, (0, typeorm_1.InjectRepository)(product_vendor_cost_entity_1.ProductVendorCost)),
    __param(8, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(9, (0, typeorm_1.InjectRepository)(user_billing_branch_entity_1.UserBillingBranch)),
    __param(10, (0, typeorm_1.InjectRepository)(warehouse_entity_1.Warehouse)),
    __param(11, (0, typeorm_1.InjectRepository)(fiscal_configuration_entity_1.FiscalConfiguration)),
    __param(12, (0, typeorm_1.InjectRepository)(billing_branch_entity_1.BillingBranch)),
    __param(13, (0, typeorm_1.InjectRepository)(uom_catalog_entity_1.UoMCatalog)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        s3_service_1.S3Service,
        inventory_batch_movements_service_1.InventoryBatchMovementsService])
], InventoryService);
//# sourceMappingURL=inventory.service.js.map