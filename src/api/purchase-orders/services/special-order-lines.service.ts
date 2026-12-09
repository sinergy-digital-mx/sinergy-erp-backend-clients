import { ForbiddenException, Injectable } from '@nestjs/common';
import {
  SPECIAL_ORDERS_SUBMODULE,
  isSubmoduleEnabled,
} from '../../rbac/utils/tenant-submodule.util';
import { DataSource } from 'typeorm';

/** Renglón de cotización abierta con un producto "Sobre pedido" (lo que Compras debe conseguir). */
export interface SpecialOrderLine {
  quotation_id: string;
  folio: string;
  quotation_date: string;
  customer_name: string | null;
  product_id: string;
  product_sku: string;
  product_name: string;
  quantity: number;
  uom_name: string | null;
}

/**
 * VEN-01 (Verdulería): Compras ve las cotizaciones vigentes ("Creada") que traen productos
 * marcados como Sobre pedido, para conseguirlos antes de convertirlas en orden.
 */
@Injectable()
export class SpecialOrderLinesService {
  constructor(private readonly dataSource: DataSource) {}

  async pending(tenantId: string): Promise<SpecialOrderLine[]> {
    const enabled = await isSubmoduleEnabled(
      (sql, params) => this.dataSource.query(sql, params),
      tenantId,
      SPECIAL_ORDERS_SUBMODULE,
    );
    if (!enabled) {
      throw new ForbiddenException('Sobre pedido no está activo para tu organización.');
    }
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT q.id AS quotation_id, q.folio, q.created_at AS quotation_date,
              COALESCE(NULLIF(c.company_name, ''), c.name) AS customer_name,
              p.id AS product_id, p.sku AS product_sku, p.name AS product_name,
              SUM(d.quantity) AS quantity, u.name AS uom_name
       FROM inv_s_quotations q
       INNER JOIN inv_s_quotation_details d ON d.quotation_id = q.id
       INNER JOIN products p ON p.id = d.product_id AND p.is_special_order = 1
       LEFT JOIN customers c ON c.id = q.customer_id
       LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
       LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
       WHERE q.tenant_id = ? AND q.general_status = 'Creada'
       GROUP BY q.id, q.folio, q.created_at, customer_name, p.id, p.sku, p.name, u.name
       ORDER BY q.created_at DESC
       LIMIT 500`,
      [tenantId],
    );
    return rows.map((row) => ({
      quotation_id: String(row.quotation_id),
      folio: String(row.folio),
      quotation_date: row.quotation_date as string,
      customer_name: (row.customer_name as string) ?? null,
      product_id: String(row.product_id),
      product_sku: String(row.product_sku),
      product_name: String(row.product_name),
      quantity: Number(row.quantity) || 0,
      uom_name: (row.uom_name as string) ?? null,
    }));
  }
}
