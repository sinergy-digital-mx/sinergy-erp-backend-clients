import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Customer } from '../../../entities/customers/customer.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { SalesOrderDetail } from '../../../entities/sales-orders/sales-order-detail.entity';
import { Product } from '../../../entities/products/product.entity';
import { ProductUoM } from '../../../entities/products/product-uom.entity';
import { QueryCustomerConsumptionDto } from '../dto/query-customer-consumption.dto';
import { estimateConsumption } from '../utils/customer-consumption.util';

type ConsumptionRaw = {
  product_id: string;
  period_quantity: string | null;
  period_amount: string | null;
  period_orders: string | null;
  purchase_days: string | null;
  first_in_period: Date | string | null;
  last_in_period: Date | string | null;
  last_purchased_at: Date | string | null;
};

/** Máximo de productos que regresa el reporte. */
const MAX_PRODUCTS = 100;

/**
 * Orden que cuenta como consumo: no cancelada y ya surtida, pagada, a crédito
 * o con factura vigente. Incluye ventas POS (misma tabla, sales_order_type = 'POS').
 * Las órdenes recién creadas sin pago ni entrega no cuentan.
 */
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

/** Cantidad en unidad base; líneas viejas sin conversión usan la cantidad capturada. */
const BASE_QTY_SQL = `CASE WHEN d.quantity_base_uom > 0 THEN d.quantity_base_uom ELSE d.quantity END`;

function toDate(value: Date | string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toNumber(value: string | null): number {
  const n = parseFloat(String(value ?? 0));
  return Number.isFinite(n) ? n : 0;
}

@Injectable()
export class CustomerConsumptionService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(SalesOrder)
    private readonly soRepo: Repository<SalesOrder>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(ProductUoM)
    private readonly productUomRepo: Repository<ProductUoM>,
  ) {}

  /**
   * Consumo estimado por producto del cliente en las últimas N semanas.
   */
  async getConsumption(
    customerId: number,
    tenantId: string,
    query: QueryCustomerConsumptionDto = {},
  ) {
    const customer = await this.customerRepo.findOne({
      where: { id: customerId, tenant_id: tenantId },
      select: ['id'],
    });
    if (!customer) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const weeks = query.weeks ?? 12;
    const now = new Date();
    const from = new Date(now);
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - weeks * 7);

    const inPeriod = `so.created_at >= :from`;
    const rows = await this.soRepo
      .createQueryBuilder('so')
      .innerJoin(SalesOrderDetail, 'd', 'd.sales_order_id = so.id')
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
      .getRawMany<ConsumptionRaw>();

    const productIds = rows.map((r) => r.product_id);
    const [products, units] = await Promise.all([
      this.loadProducts(productIds, tenantId),
      this.loadBaseUnits(productIds),
    ]);

    const items = rows.map((row) => {
      const product = products.get(row.product_id);
      const estimate = estimateConsumption({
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

  private async loadProducts(ids: string[], tenantId: string) {
    const map = new Map<string, Product>();
    if (!ids.length) return map;
    const products = await this.productRepo.find({
      where: { id: In(ids), tenant_id: tenantId },
      select: ['id', 'name', 'sku'],
    });
    for (const p of products) map.set(p.id, p);
    return map;
  }

  /** Nombre de la unidad base de cada producto (product_uoms.is_base). */
  private async loadBaseUnits(ids: string[]) {
    const map = new Map<string, string>();
    if (!ids.length) return map;
    const rows = await this.productUomRepo
      .createQueryBuilder('pu')
      .innerJoin('pu.uom', 'u')
      .select('pu.product_id', 'product_id')
      .addSelect('u.name', 'name')
      .where('pu.product_id IN (:...ids)', { ids })
      .andWhere('pu.is_base = 1')
      .getRawMany<{ product_id: string; name: string }>();
    for (const r of rows) if (!map.has(r.product_id)) map.set(r.product_id, r.name);
    return map;
  }
}
