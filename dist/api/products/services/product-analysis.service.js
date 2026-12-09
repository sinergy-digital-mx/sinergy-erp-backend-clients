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
exports.ProductAnalysisService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const product_entity_1 = require("../../../entities/products/product.entity");
const unit_amount_util_1 = require("../../../common/utils/unit-amount.util");
const price_update_data_service_1 = require("../../price-updates/services/price-update-data.service");
const price_update_util_1 = require("../../price-updates/utils/price-update.util");
let ProductAnalysisService = class ProductAnalysisService {
    dataSource;
    priceData;
    constructor(dataSource, priceData) {
        this.dataSource = dataSource;
        this.priceData = priceData;
    }
    async getAnalysis(productId, tenantId) {
        const product = await this.dataSource
            .getRepository(product_entity_1.Product)
            .findOne({ where: { id: productId, tenant_id: tenantId } });
        if (!product) {
            throw new common_1.NotFoundException(`Producto con ID ${productId} no encontrado`);
        }
        const [uomMap, purchaseMap, lists, prices] = await Promise.all([
            this.priceData.loadUoms([product.id]),
            this.priceData.loadPurchases(tenantId, [product.id]),
            this.priceData.loadLists(tenantId, { activeOnly: true }),
            this.loadPrices(product.id),
        ]);
        const uoms = uomMap.get(product.id) ?? [];
        const purchases = purchaseMap.get(product.id) ?? [];
        const baseUom = uoms.find((uom) => uom.is_base) ?? uoms[0] ?? null;
        const baseFactor = baseUom?.factor ?? 1;
        let costSource = null;
        let averageCost = (0, price_update_util_1.meanCost)(purchases.map((purchase) => purchase.base_cost));
        let lastCost = purchases[0]?.base_cost ?? null;
        if (averageCost != null) {
            costSource = 'purchases';
        }
        else {
            const vendor = await this.loadVendorBaseCost(product.id, baseFactor);
            if (vendor != null) {
                averageCost = vendor;
                lastCost = null;
                costSource = 'vendor_costs';
            }
        }
        const target = product.target_margin_percent;
        const scale = (cost, factor) => cost == null ? null : (0, unit_amount_util_1.roundUnitAmount)(cost * ((factor > 0 ? factor : 1) / (baseFactor > 0 ? baseFactor : 1)));
        const uomRows = uoms.map((uom) => {
            const uomCost = scale(averageCost, uom.factor);
            return {
                product_uom_id: uom.id,
                uom_name: uom.name,
                factor: uom.factor,
                is_base: uom.is_base,
                average_cost: uomCost,
                last_cost: scale(lastCost, uom.factor),
                recommended_price: averageCost != null && target != null
                    ? (0, price_update_util_1.priceFromMargin)(averageCost, target, uom.factor, baseFactor)
                    : null,
                prices: lists.map((list) => {
                    const price = prices.get(`${list.id}|${uom.id}`) ?? null;
                    return {
                        price_list_id: list.id,
                        price_list_name: list.name,
                        label: list.label,
                        list_margin_percent: list.margin_percent,
                        price,
                        actual_margin_percent: price != null && uomCost != null && uomCost > 0
                            ? Math.round((price / uomCost - 1) * 10000) / 100
                            : null,
                    };
                }),
            };
        });
        return {
            product_id: product.id,
            target_margin_percent: target,
            cost_source: costSource,
            base_uom_name: baseUom?.name ?? null,
            average_cost: averageCost,
            last_cost: lastCost,
            last_purchase: purchases[0]
                ? { folio: purchases[0].folio, purchased_at: purchases[0].purchased_at }
                : null,
            purchases: purchases.map(({ folio, purchased_at, base_cost }) => ({ folio, purchased_at, base_cost })),
            uoms: uomRows,
            empty_reason: !uoms.length
                ? 'El producto no tiene unidades. Asigna una en la pestaña Unidades.'
                : averageCost == null
                    ? 'Sin compras recibidas ni costos de proveedor: no hay costo promedio para calcular.'
                    : null,
        };
    }
    async loadPrices(productId) {
        const rows = (await this.dataSource.query(`SELECT price_list_id, product_uom_id, price FROM product_prices WHERE product_id = ?`, [productId]));
        const map = new Map();
        for (const row of rows) {
            const value = Number(row.price);
            if (Number.isFinite(value))
                map.set(`${row.price_list_id}|${row.product_uom_id}`, value);
        }
        return map;
    }
    async loadVendorBaseCost(productId, baseFactor) {
        const rows = (await this.dataSource.query(`SELECT pvc.cost, pu.factor
       FROM product_vendor_costs pvc
       INNER JOIN product_uoms pu ON pu.id = pvc.product_uom_id
       WHERE pvc.product_id = ? AND pvc.currency = 'MXN'`, [productId]));
        const base = baseFactor > 0 ? baseFactor : 1;
        return (0, price_update_util_1.meanCost)(rows.map((row) => {
            const factor = Number(row.factor) > 0 ? Number(row.factor) : 1;
            const cost = Number(row.cost);
            return Number.isFinite(cost) ? (cost / factor) * base : null;
        }));
    }
};
exports.ProductAnalysisService = ProductAnalysisService;
exports.ProductAnalysisService = ProductAnalysisService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        price_update_data_service_1.PriceUpdateDataService])
], ProductAnalysisService);
//# sourceMappingURL=product-analysis.service.js.map