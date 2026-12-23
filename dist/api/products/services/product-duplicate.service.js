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
exports.ProductDuplicateService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const product_entity_1 = require("../../../entities/products/product.entity");
const product_uom_entity_1 = require("../../../entities/products/product-uom.entity");
const product_price_entity_1 = require("../../../entities/products/product-price.entity");
const product_vendor_cost_entity_1 = require("../../../entities/products/product-vendor-cost.entity");
const product_discount_entity_1 = require("../../../entities/products/product-discount.entity");
const product_attribute_assignment_entity_1 = require("../../../entities/products/product-attribute-assignment.entity");
const inventory_transfer_status_enum_1 = require("../../../entities/inventory/inventory-transfer-status.enum");
let ProductDuplicateService = class ProductDuplicateService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async duplicate(sourceId, rawSku, tenantId) {
        const sku = rawSku?.trim();
        if (!sku) {
            throw new common_1.BadRequestException('Escribe el SKU del producto nuevo.');
        }
        return this.dataSource.transaction(async (manager) => {
            const source = await manager.findOne(product_entity_1.Product, { where: { id: sourceId, tenant_id: tenantId } });
            if (!source) {
                throw new common_1.NotFoundException(`Producto con ID ${sourceId} no encontrado`);
            }
            if (sku === source.sku) {
                throw new common_1.BadRequestException('El producto nuevo necesita un SKU distinto al original.');
            }
            const taken = await manager.findOne(product_entity_1.Product, { where: { tenant_id: tenantId, sku } });
            if (taken) {
                throw new common_1.ConflictException(`Ya existe un producto con SKU "${sku}"`);
            }
            const copy = await manager.save(product_entity_1.Product, manager.create(product_entity_1.Product, {
                tenant_id: tenantId,
                sku,
                external_sku: null,
                name: source.name,
                description: source.description,
                photo: null,
                is_active: true,
                is_special_order: source.is_special_order,
                item_kind: source.item_kind,
                category_id: source.category_id,
                subcategory_id: source.subcategory_id,
                sat_clave: source.sat_clave,
                invoice_description: source.invoice_description,
                sells_by_measure: source.sells_by_measure,
                sells_by_weight: source.sells_by_weight,
                measure_options: source.measure_options,
                freight_list_id: source.freight_list_id,
                target_margin_percent: source.target_margin_percent,
            }));
            const uomIdMap = new Map();
            const uoms = await manager.find(product_uom_entity_1.ProductUoM, { where: { product_id: source.id } });
            for (const uom of uoms) {
                const saved = await manager.save(product_uom_entity_1.ProductUoM, manager.create(product_uom_entity_1.ProductUoM, {
                    product_id: copy.id,
                    uom_catalog_id: uom.uom_catalog_id,
                    factor: uom.factor,
                    is_base: uom.is_base,
                    parent_uom_id: uom.parent_uom_id,
                }));
                uomIdMap.set(uom.id, saved.id);
            }
            await this.copyRows(manager, product_price_entity_1.ProductPrice, source.id, copy.id, uomIdMap);
            await this.copyRows(manager, product_vendor_cost_entity_1.ProductVendorCost, source.id, copy.id, uomIdMap);
            await this.copyRows(manager, product_discount_entity_1.ProductDiscount, source.id, copy.id, uomIdMap);
            await this.copyRows(manager, product_attribute_assignment_entity_1.ProductAttributeAssignment, source.id, copy.id, uomIdMap);
            const keptReason = await this.keepActiveReason(manager, tenantId, source.id);
            if (!keptReason && source.is_active) {
                await manager.update(product_entity_1.Product, { id: source.id, tenant_id: tenantId }, { is_active: false });
            }
            return {
                product_id: copy.id,
                source_product_id: source.id,
                source_deactivated: !keptReason,
                source_kept_active_reason: keptReason,
            };
        });
    }
    async copyRows(manager, entity, sourceId, targetId, uomIdMap) {
        const rows = await manager.find(entity, { where: { product_id: sourceId } });
        for (const row of rows) {
            const { id: _id, created_at: _created, updated_at: _updated, ...rest } = row;
            const data = { ...rest, product_id: targetId };
            if ('product_uom_id' in data && data.product_uom_id) {
                const mapped = uomIdMap.get(String(data.product_uom_id));
                if (!mapped)
                    continue;
                data.product_uom_id = mapped;
            }
            await manager.save(entity, manager.create(entity, data));
        }
    }
    async keepActiveReason(manager, tenantId, productId) {
        const [stock] = (await manager.query(`SELECT COUNT(*) AS n FROM inv_s_batches WHERE tenant_id = ? AND product_id = ? AND available_quantity > 0`, [tenantId, productId]));
        if (Number(stock?.n ?? 0) > 0) {
            return 'El producto original tiene inventario. Dalo de baja o transfiérelo y luego desactívalo.';
        }
        const [transfers] = (await manager.query(`SELECT COUNT(DISTINCT t.id) AS n
       FROM inv_s_inventory_transfers t
       INNER JOIN inv_s_inventory_transfer_lines l ON l.inventory_transfer_id = t.id
       INNER JOIN inv_s_batches b ON b.id = l.source_inventory_batch_id
       WHERE t.tenant_id = ? AND b.product_id = ? AND t.status IN (?)`, [tenantId, productId, [...inventory_transfer_status_enum_1.OPEN_TRANSFER_STATUSES]]));
        if (Number(transfers?.n ?? 0) > 0) {
            return 'El producto original tiene transferencias abiertas. Recíbelas o cancélalas y luego desactívalo.';
        }
        return null;
    }
};
exports.ProductDuplicateService = ProductDuplicateService;
exports.ProductDuplicateService = ProductDuplicateService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], ProductDuplicateService);
//# sourceMappingURL=product-duplicate.service.js.map