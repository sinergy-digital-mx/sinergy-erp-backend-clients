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
exports.CustomerConsumptionService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const sales_order_detail_entity_1 = require("../../../entities/sales-orders/sales-order-detail.entity");
const product_entity_1 = require("../../../entities/products/product.entity");
const product_uom_entity_1 = require("../../../entities/products/product-uom.entity");
const customer_consumption_util_1 = require("../utils/customer-consumption.util");
const MAX_PRODUCTS = 100;
const CONSUMED_ORDER_SQL = `so.general_status <> 'Cancelada' AND (
  so.general_status = 'Surtida'
  OR so.payment_status = 'Pagado'
  OR so.is_credit = 1
  OR EXISTS (
    SELECT 1 FROM electronic_invoices ei
    WHERE ei.tenant_id = so.tenant_id
      AND ei.source_module = 'sales_orders'
      AND (ei.source_id = so.id OR ei.id IN (
        SELECT eio.electronic_invoice_id FROM electronic_invoice_orders eio WHERE eio.sales_order_id = so.id
      ))
      AND ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
      AND (ei.sat_status IS NULL OR ei.sat_status <> 'Cancelado')
  )
)`;
const BASE_QTY_SQL = `CASE WHEN d.quantity_base_uom > 0 THEN d.quantity_base_uom ELSE d.quantity END`;
function toDate(value) {
    if (!value)
        return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
}
function toNumber(value) {
    const n = parseFloat(String(value ?? 0));
    return Number.isFinite(n) ? n : 0;
}
let CustomerConsumptionService = class CustomerConsumptionService {
    customerRepo;
    soRepo;
    productRepo;
    productUomRepo;
    constructor(customerRepo, soRepo, productRepo, productUomRepo) {
        this.customerRepo = customerRepo;
        this.soRepo = soRepo;
        this.productRepo = productRepo;
        this.productUomRepo = productUomRepo;
    }
    async getConsumption(customerId, tenantId, query = {}) {
        const customer = await this.customerRepo.findOne({
            where: { id: customerId, tenant_id: tenantId },
            select: ['id'],
        });
        if (!customer) {
            throw new common_1.NotFoundException('Cliente no encontrado');
        }
        const weeks = query.weeks ?? 12;
        const now = new Date();
        const from = new Date(now);
        from.setHours(0, 0, 0, 0);
        from.setDate(from.getDate() - weeks * 7);
        const inPeriod = `so.created_at >= :from`;
        const rows = await this.soRepo
            .createQueryBuilder('so')
            .innerJoin(sales_order_detail_entity_1.SalesOrderDetail, 'd', 'd.sales_order_id = so.id')
            .select('d.product_id', 'product_id')
            .addSelect(`SUM(CASE WHEN ${inPeriod} THEN ${BASE_QTY_SQL} ELSE 0 END)`, 'period_quantity')
            .addSelect(`SUM(CASE WHEN ${inPeriod} THEN d.quantity * d.unit_price ELSE 0 END)`, 'period_amount')
            .addSelect(`COUNT(DISTINCT CASE WHEN ${inPeriod} THEN so.id END)`, 'period_orders')
            .addSelect(`COUNT(DISTINCT CASE WHEN ${inPeriod} THEN DATE(so.created_at) END)`, 'purchase_days')
            .addSelect(`MIN(CASE WHEN ${inPeriod} THEN so.created_at END)`, 'first_in_period')
            .addSelect(`MAX(CASE WHEN ${inPeriod} THEN so.created_at END)`, 'last_in_period')
            .addSelect('MAX(so.created_at)', 'last_purchased_at')
            .where('so.tenant_id = :tenantId', { tenantId })
            .andWhere('so.customer_id = :customerId', { customerId })
            .andWhere(CONSUMED_ORDER_SQL)
            .setParameter('from', from)
            .groupBy('d.product_id')
            .having(`SUM(CASE WHEN ${inPeriod} THEN ${BASE_QTY_SQL} ELSE 0 END) > 0`)
            .orderBy('period_quantity', 'DESC')
            .limit(MAX_PRODUCTS)
            .getRawMany();
        const productIds = rows.map((r) => r.product_id);
        const [products, units] = await Promise.all([
            this.loadProducts(productIds, tenantId),
            this.loadBaseUnits(productIds),
        ]);
        const items = rows.map((row) => {
            const product = products.get(row.product_id);
            const estimate = (0, customer_consumption_util_1.estimateConsumption)({
                periodQuantity: toNumber(row.period_quantity),
                purchaseDays: Number(row.purchase_days) || 0,
                firstPurchaseAt: toDate(row.first_in_period),
                lastPurchaseAt: toDate(row.last_in_period),
                weeks,
                now,
            });
            const lastPurchased = toDate(row.last_purchased_at);
            return {
                product_id: row.product_id,
                name: product?.name ?? null,
                sku: product?.sku ?? null,
                unit: units.get(row.product_id) ?? null,
                period_quantity: toNumber(row.period_quantity),
                period_amount: Math.round(toNumber(row.period_amount) * 100) / 100,
                period_orders: Number(row.period_orders) || 0,
                purchase_days: Number(row.purchase_days) || 0,
                last_purchased_at: lastPurchased ? lastPurchased.toISOString() : null,
                ...estimate,
            };
        });
        return {
            customer_id: customerId,
            weeks,
            from: from.toISOString(),
            to: now.toISOString(),
            products_count: items.length,
            overdue_count: items.filter((i) => i.due_status === 'overdue').length,
            soon_count: items.filter((i) => i.due_status === 'soon').length,
            items,
        };
    }
    async loadProducts(ids, tenantId) {
        const map = new Map();
        if (!ids.length)
            return map;
        const products = await this.productRepo.find({
            where: { id: (0, typeorm_2.In)(ids), tenant_id: tenantId },
            select: ['id', 'name', 'sku'],
        });
        for (const p of products)
            map.set(p.id, p);
        return map;
    }
    async loadBaseUnits(ids) {
        const map = new Map();
        if (!ids.length)
            return map;
        const rows = await this.productUomRepo
            .createQueryBuilder('pu')
            .innerJoin('pu.uom', 'u')
            .select('pu.product_id', 'product_id')
            .addSelect('u.name', 'name')
            .where('pu.product_id IN (:...ids)', { ids })
            .andWhere('pu.is_base = 1')
            .getRawMany();
        for (const r of rows)
            if (!map.has(r.product_id))
                map.set(r.product_id, r.name);
        return map;
    }
};
exports.CustomerConsumptionService = CustomerConsumptionService;
exports.CustomerConsumptionService = CustomerConsumptionService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(customer_entity_1.Customer)),
    __param(1, (0, typeorm_1.InjectRepository)(sales_order_entity_1.SalesOrder)),
    __param(2, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(3, (0, typeorm_1.InjectRepository)(product_uom_entity_1.ProductUoM)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], CustomerConsumptionService);
//# sourceMappingURL=customer-consumption.service.js.map