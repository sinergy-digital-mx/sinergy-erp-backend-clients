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
exports.SalesOrderProductsPickerService = void 0;
const common_1 = require("@nestjs/common");
const inventory_service_1 = require("../../inventory/inventory.service");
const customer_product_service_1 = require("../../customers/services/customer-product.service");
const product_service_1 = require("../../products/product.service");
const sale_uoms_util_1 = require("../../products/utils/sale-uoms.util");
const product_item_kind_enum_1 = require("../../../entities/products/product-item-kind.enum");
const sales_order_sale_scope_enum_1 = require("../../../entities/sales-orders/sales-order-sale-scope.enum");
let SalesOrderProductsPickerService = class SalesOrderProductsPickerService {
    inventoryService;
    productService;
    customerProducts;
    constructor(inventoryService, productService, customerProducts) {
        this.inventoryService = inventoryService;
        this.productService = productService;
        this.customerProducts = customerProducts;
    }
    async getSummary(tenantId, query, options) {
        if (query.only_customer_id) {
            const productIds = await this.customerProducts.productIds(tenantId, query.only_customer_id);
            if (!productIds.length)
                return this.emptySummary(query, query.limit ?? 40);
            query = { ...query, product_ids: productIds };
        }
        const summary = await this.findSummary(tenantId, query, options);
        if (summary.data?.length || !query.search?.trim() || (query.page ?? 1) > 1) {
            return this.withSaleUoms(tenantId, query, summary);
        }
        const fixed = await this.productService.correctSearch(tenantId, query.search);
        if (!fixed)
            return summary;
        return this.withSaleUoms(tenantId, query, await this.findSummary(tenantId, { ...query, search: fixed }, options));
    }
    async withSaleUoms(tenantId, query, summary) {
        const rows = summary.data ?? [];
        if (!rows.length)
            return summary;
        const uoms = await this.productService.loadSaleUoms(tenantId, Array.from(new Set(rows.map((row) => row.product_id))), query.fiscal_configuration_id ?? null, query.billing_branch_id ?? null);
        return {
            ...summary,
            data: rows.map((row) => ({ ...row, uoms: (0, sale_uoms_util_1.rowSaleUoms)(row, uoms.get(row.product_id) ?? []) })),
        };
    }
    async findSummary(tenantId, query, options) {
        const summary = await this.getStockSummary(tenantId, query, options);
        if (!options?.includeOutOfStock)
            return summary;
        const saleScope = query.sale_scope ?? sales_order_sale_scope_enum_1.SalesOrderSaleScope.Inventory;
        if (saleScope === sales_order_sale_scope_enum_1.SalesOrderSaleScope.Services)
            return summary;
        return this.appendCatalogGoods(tenantId, query, summary);
    }
    async appendCatalogGoods(tenantId, query, summary) {
        const limit = Math.min(query.limit && query.limit > 0 ? query.limit : 40, 100);
        const remaining = limit - (summary.data?.length ?? 0);
        if (remaining <= 0)
            return summary;
        const seenIds = Array.from(new Set((summary.data ?? []).map((row) => row.product_id)));
        const catalog = await this.productService.findCatalogSummary(tenantId, {
            search: query.search,
            page: 1,
            limit: remaining,
            billing_branch_id: query.billing_branch_id,
            fiscal_configuration_id: query.fiscal_configuration_id,
            exclude_product_ids: seenIds,
            product_ids: query.product_ids,
        }, product_item_kind_enum_1.ProductItemKind.Goods);
        const data = [...(summary.data ?? []), ...catalog.data];
        return {
            ...summary,
            data,
            total: Math.max(summary.total ?? 0, data.length),
            totalPages: Math.max(summary.totalPages ?? 0, data.length ? 1 : 0),
        };
    }
    async getStockSummary(tenantId, query, options) {
        const saleScope = query.sale_scope ?? sales_order_sale_scope_enum_1.SalesOrderSaleScope.Inventory;
        if (saleScope === sales_order_sale_scope_enum_1.SalesOrderSaleScope.Services) {
            return this.productService.findServiceCatalogSummary(tenantId, query);
        }
        if (saleScope === sales_order_sale_scope_enum_1.SalesOrderSaleScope.Inventory) {
            try {
                const goods = await this.inventoryService.getBranchInventorySummary(tenantId, query.billing_branch_id, {
                    fiscal_configuration_id: query.fiscal_configuration_id,
                    search: query.search,
                    only_available: true,
                    product_ids: query.product_ids,
                    page: query.page ?? 1,
                    limit: query.limit ?? 40,
                });
                return this.tagGoods(goods);
            }
            catch (error) {
                if (options?.includeOutOfStock && error instanceof common_1.NotFoundException) {
                    return this.emptySummary(query, query.limit ?? 40);
                }
                throw error;
            }
        }
        return this.getCombinedSummary(tenantId, query);
    }
    async getCombinedSummary(tenantId, query) {
        const page = query.page && query.page > 0 ? query.page : 1;
        const limit = Math.min(query.limit && query.limit > 0 ? query.limit : 40, 100);
        const fetchLimit = Math.min(page * limit, 100);
        const [services, goods] = await Promise.all([
            this.productService.findServiceCatalogSummary(tenantId, {
                ...query,
                page: 1,
                limit: fetchLimit,
            }),
            this.inventoryService
                .getBranchInventorySummary(tenantId, query.billing_branch_id, {
                fiscal_configuration_id: query.fiscal_configuration_id,
                search: query.search,
                only_available: true,
                product_ids: query.product_ids,
                page: 1,
                limit: fetchLimit,
            })
                .then((summary) => this.tagGoods(summary))
                .catch((error) => {
                if (error instanceof common_1.NotFoundException) {
                    return this.emptySummary(query, fetchLimit);
                }
                throw error;
            }),
        ]);
        const seen = new Set();
        const merged = [...services.data, ...goods.data].filter((row) => {
            if (seen.has(row.product_id)) {
                return false;
            }
            seen.add(row.product_id);
            return true;
        });
        const start = (page - 1) * limit;
        const data = merged.slice(start, start + limit);
        const total = merged.length;
        return {
            billing_branch_id: query.billing_branch_id,
            fiscal_configuration_id: query.fiscal_configuration_id,
            warehouses: goods.warehouses ?? [],
            applied_warehouse_id: goods.applied_warehouse_id ?? null,
            data,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 0,
        };
    }
    emptySummary(query, limit) {
        return {
            billing_branch_id: query.billing_branch_id,
            fiscal_configuration_id: query.fiscal_configuration_id,
            warehouses: [],
            applied_warehouse_id: null,
            data: [],
            total: 0,
            page: 1,
            limit,
            totalPages: 0,
        };
    }
    tagGoods(summary) {
        return {
            ...summary,
            data: (summary.data ?? []).map((row) => ({
                ...row,
                item_kind: row.item_kind ?? product_item_kind_enum_1.ProductItemKind.Goods,
            })),
        };
    }
};
exports.SalesOrderProductsPickerService = SalesOrderProductsPickerService;
exports.SalesOrderProductsPickerService = SalesOrderProductsPickerService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [inventory_service_1.InventoryService,
        product_service_1.ProductService,
        customer_product_service_1.CustomerProductService])
], SalesOrderProductsPickerService);
//# sourceMappingURL=sales-order-products-picker.service.js.map