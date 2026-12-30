import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

const LIMIT = 15;

export interface ProductMovement {
  id: string;
  folio: string;
  date: Date;
  party: string;
  status: string;
  quantity: number;
  uom: string;
  unit_price: number;
  currency: string;
}

export interface ProductMovementHistory {
  /** Ventas de ese producto al cliente de la orden. */
  customer: ProductMovement[];
  /** Ventas a cualquier cliente. */
  sales: ProductMovement[];
  /** Compras a proveedores; null si el usuario no puede ver compras. */
  purchases: ProductMovement[] | null;
}

/** Una compra del cliente: precio sin IVA, ya con el descuento del renglón. */
export interface CustomerProductPurchase {
  date: Date;
  folio: string;
  quantity: number;
  uom: string;
  unit_price: number;
  currency: string;
}

/** Últimos movimientos de un producto, para decidir cantidad y precio al capturar una orden. */
@Injectable()
export class ProductMovementHistoryService {
  constructor(private readonly dataSource: DataSource) {}

  async find(
    tenantId: string,
    productId: string,
    options: { customerId?: number | null; excludeOrderId?: string | null; includePurchases: boolean },
  ): Promise<ProductMovementHistory> {
    const [customer, sales, purchases] = await Promise.all([
      options.customerId ? this.sales(tenantId, productId, options.excludeOrderId, options.customerId) : Promise.resolve([]),
      this.sales(tenantId, productId, options.excludeOrderId),
      options.includePurchases ? this.purchases(tenantId, productId) : Promise.resolve(null),
    ]);
    return { customer, sales, purchases };
  }

  /** Últimas 10 veces que el cliente compró el producto y a qué precio. */
  async customerPurchases(tenantId: string, productId: string, customerId: number): Promise<CustomerProductPurchase[]> {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT so.folio, so.created_at AS date, so.currency, d.quantity, u.name AS uom,
              d.unit_price - COALESCE(d.discount_unit, 0) AS unit_price
         FROM inv_s_sales_order_details d
         JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
         LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE d.product_id = ? AND so.tenant_id = ? AND so.customer_id = ? AND so.general_status <> 'Cancelada'
        ORDER BY so.created_at DESC
        LIMIT 10`,
      [productId, tenantId, customerId],
    );
    return rows.map((row) => ({
      date: row.date as Date,
      folio: String(row.folio ?? ''),
      quantity: Number(row.quantity) || 0,
      uom: String(row.uom ?? ''),
      unit_price: Number(row.unit_price) || 0,
      currency: String(row.currency || 'MXN'),
    }));
  }

  private async sales(
    tenantId: string,
    productId: string,
    excludeOrderId?: string | null,
    customerId?: number | null,
  ): Promise<ProductMovement[]> {
    const params: unknown[] = [productId, tenantId];
    if (customerId) params.push(customerId);
    if (excludeOrderId) params.push(excludeOrderId);
    const rows = await this.dataSource.query(
      `SELECT so.id, so.folio, so.created_at AS date, so.general_status AS status, so.currency,
              d.quantity, d.unit_price, u.name AS uom,
              COALESCE(NULLIF(so.walk_in_name, ''), NULLIF(c.company_name, ''), TRIM(CONCAT(COALESCE(c.name, ''), ' ', COALESCE(c.lastname, '')))) AS party
         FROM inv_s_sales_order_details d
         JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
         LEFT JOIN customers c ON c.id = so.customer_id
         LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE d.product_id = ? AND so.tenant_id = ? AND so.general_status <> 'Cancelada'
          ${customerId ? 'AND so.customer_id = ?' : ''}
          ${excludeOrderId ? 'AND so.id <> ?' : ''}
        ORDER BY so.created_at DESC
        LIMIT ${LIMIT}`,
      params,
    );
    return rows.map(toMovement);
  }

  private async purchases(tenantId: string, productId: string): Promise<ProductMovement[]> {
    const rows = await this.dataSource.query(
      `SELECT po.id, po.folio, po.created_at AS date, po.general_status AS status, po.payment_currency AS currency,
              d.quantity, d.unit_total AS unit_price, u.name AS uom,
              COALESCE(NULLIF(v.company_name, ''), v.name) AS party
         FROM inv_s_purchase_order_batch_detail d
         JOIN inv_s_purchase_order_batch po ON po.id = d.purchase_order_batch_id
         LEFT JOIN vendors v ON v.id = po.vendor_id
         LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE d.product_id = ? AND po.tenant_id = ? AND po.general_status <> 'Cancelada'
        ORDER BY po.created_at DESC
        LIMIT ${LIMIT}`,
      [productId, tenantId],
    );
    return rows.map(toMovement);
  }
}

function toMovement(row: Record<string, unknown>): ProductMovement {
  return {
    id: String(row.id),
    folio: String(row.folio ?? ''),
    date: row.date as Date,
    party: String(row.party ?? '').trim(),
    status: String(row.status ?? ''),
    quantity: Number(row.quantity) || 0,
    uom: String(row.uom ?? ''),
    unit_price: Number(row.unit_price) || 0,
    currency: String(row.currency || 'MXN'),
  };
}
