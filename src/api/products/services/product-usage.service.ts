import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

/** Un tipo de registro (cotización, venta, compra…) que usa al producto o a una de sus unidades. */
export interface ProductUsageSource {
  key: string;
  label: string;
  count: number;
}

export interface ProductUsage {
  total: number;
  sources: ProductUsageSource[];
}

type Queryable = DataSource | EntityManager;

interface UsageQuery {
  key: string;
  /** Etiqueta en singular / plural para el mensaje al usuario. */
  singular: string;
  plural: string;
  sql: string;
}

/**
 * Registros que referencian al producto. Si hay alguno, el SKU queda bloqueado (PRD-03).
 * Las ventas de POS y las facturas cuelgan de `inv_s_sales_order_details`.
 */
const PRODUCT_USAGE_QUERIES: UsageQuery[] = [
  {
    key: 'quotations',
    singular: 'cotización',
    plural: 'cotizaciones',
    sql: `SELECT COUNT(DISTINCT quotation_id) AS n FROM inv_s_quotation_details WHERE product_id = ?`,
  },
  {
    key: 'sales_orders',
    singular: 'orden de venta / venta de POS',
    plural: 'órdenes de venta / ventas de POS',
    sql: `SELECT COUNT(DISTINCT sales_order_id) AS n FROM inv_s_sales_order_details WHERE product_id = ?`,
  },
  {
    key: 'purchase_orders',
    singular: 'orden de compra',
    plural: 'órdenes de compra',
    sql: `SELECT COUNT(DISTINCT purchase_order_batch_id) AS n FROM inv_s_purchase_order_batch_detail
          WHERE product_id = ? OR received_original_product_id = ?`,
  },
  {
    key: 'inventory_batches',
    singular: 'lote de inventario',
    plural: 'lotes de inventario',
    sql: `SELECT COUNT(*) AS n FROM inv_s_batches WHERE product_id = ?`,
  },
  {
    key: 'stock_movements',
    singular: 'movimiento de inventario',
    plural: 'movimientos de inventario',
    sql: `SELECT COUNT(*) AS n FROM inv_s_stock_ledger WHERE product_id = ?`,
  },
  {
    key: 'transfers',
    singular: 'transferencia',
    plural: 'transferencias',
    sql: `SELECT COUNT(*) AS n FROM inv_s_inventory_transfers WHERE product_id = ?`,
  },
  {
    key: 'audits',
    singular: 'auditoría de inventario',
    plural: 'auditorías de inventario',
    sql: `SELECT COUNT(*) AS n FROM inv_s_inventory_audits WHERE product_id = ?`,
  },
  {
    key: 'service_subscriptions',
    singular: 'suscripción de servicio',
    plural: 'suscripciones de servicio',
    sql: `SELECT COUNT(*) AS n FROM service_subscriptions WHERE product_id = ?`,
  },
];

/**
 * Registros que usan una unidad concreta del producto (fila de `product_uoms`).
 * Parámetros: `product_uoms.id` o (`product_id`, `uom_catalog_id`) según la tabla.
 */
const PRODUCT_UOM_USAGE_QUERIES: Array<UsageQuery & { params: 'row' | 'catalog' | 'po' }> = [
  {
    key: 'quotations',
    singular: 'cotización',
    plural: 'cotizaciones',
    params: 'row',
    sql: `SELECT COUNT(DISTINCT quotation_id) AS n FROM inv_s_quotation_details WHERE product_uom_id = ?`,
  },
  {
    key: 'sales_orders',
    singular: 'orden de venta / venta de POS',
    plural: 'órdenes de venta / ventas de POS',
    params: 'row',
    sql: `SELECT COUNT(DISTINCT sales_order_id) AS n FROM inv_s_sales_order_details WHERE product_uom_id = ?`,
  },
  {
    key: 'purchase_orders',
    singular: 'orden de compra',
    plural: 'órdenes de compra',
    params: 'po',
    sql: `SELECT COUNT(DISTINCT purchase_order_batch_id) AS n FROM inv_s_purchase_order_batch_detail
          WHERE product_uom_id = ?
             OR (product_id = ? AND (received_original_uom_id = ? OR received_converted_uom_id = ?))`,
  },
  {
    key: 'inventory_batches',
    singular: 'lote de inventario',
    plural: 'lotes de inventario',
    params: 'catalog',
    sql: `SELECT COUNT(*) AS n FROM inv_s_batches WHERE product_id = ? AND uom_id = ?`,
  },
  {
    key: 'stock_movements',
    singular: 'movimiento de inventario',
    plural: 'movimientos de inventario',
    params: 'catalog',
    sql: `SELECT COUNT(*) AS n FROM inv_s_stock_ledger WHERE product_id = ? AND uom_id = ?`,
  },
  {
    key: 'transfers',
    singular: 'transferencia',
    plural: 'transferencias',
    params: 'catalog',
    sql: `SELECT COUNT(*) AS n FROM inv_s_inventory_transfers WHERE product_id = ? AND uom_id = ?`,
  },
  {
    key: 'service_subscriptions',
    singular: 'suscripción de servicio',
    plural: 'suscripciones de servicio',
    params: 'row',
    sql: `SELECT COUNT(*) AS n FROM service_subscriptions WHERE product_uom_id = ?`,
  },
];

/**
 * Dice dónde se usa un producto o una de sus unidades.
 * - PRD-03: bloquear el cambio de SKU cuando el producto ya tiene registros.
 * - PRD-05: no borrar ni cambiar de unidad/factor una UOM que ya se usó; el mensaje dice dónde.
 */
@Injectable()
export class ProductUsageService {
  constructor(private readonly dataSource: DataSource) {}

  async getProductUsage(productId: string, db: Queryable = this.dataSource): Promise<ProductUsage> {
    const sources = await Promise.all(
      PRODUCT_USAGE_QUERIES.map(async (query) => {
        const params = query.key === 'purchase_orders' ? [productId, productId] : [productId];
        return this.toSource(query, await this.count(db, query.sql, params));
      }),
    );
    return this.summarize(sources);
  }

  async getProductUomUsage(
    row: { id: string; product_id: string; uom_catalog_id: string },
    db: Queryable = this.dataSource,
  ): Promise<ProductUsage> {
    const sources = await Promise.all(
      PRODUCT_UOM_USAGE_QUERIES.map(async (query) => {
        const params =
          query.params === 'row'
            ? [row.id]
            : query.params === 'catalog'
              ? [row.product_id, row.uom_catalog_id]
              : [row.id, row.product_id, row.uom_catalog_id, row.uom_catalog_id];
        return this.toSource(query, await this.count(db, query.sql, params));
      }),
    );
    return this.summarize(sources);
  }

  /** "2 órdenes de compra, 5 movimientos de inventario". */
  describe(usage: ProductUsage): string {
    return usage.sources.map((source) => source.label).join(', ');
  }

  private toSource(query: UsageQuery, count: number): ProductUsageSource {
    return {
      key: query.key,
      count,
      label: `${count} ${count === 1 ? query.singular : query.plural}`,
    };
  }

  private summarize(sources: ProductUsageSource[]): ProductUsage {
    const used = sources.filter((source) => source.count > 0);
    return { total: used.reduce((sum, source) => sum + source.count, 0), sources: used };
  }

  private async count(db: Queryable, sql: string, params: unknown[]): Promise<number> {
    const rows = (await db.query(sql, params)) as Array<{ n: number | string }>;
    return Number(rows[0]?.n ?? 0) || 0;
  }
}
