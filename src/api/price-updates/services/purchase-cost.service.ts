import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { roundUnitAmount } from '../../../common/utils/unit-amount.util';
import { QueryPurchaseCostsDto, SavePurchaseCostDto } from '../dto/purchase-cost.dto';
import { SourceOperation } from '../utils/price-rule.util';
import { PriceRuleService } from './price-rule.service';
import { PriceUpdateDataService } from './price-update-data.service';

export interface PurchaseCostRow {
  id: string;
  code: string;
  name: string;
  /** Unidad base del producto. */
  unit: string;
  /** Presentación en la que se da el costo ("caja") y cuántas unidades base trae. */
  cost_unit: string | null;
  cost_divisor: number;
  cost: number | null;
  previous_cost: number | null;
  note: string | null;
  updated_at: Date | null;
  updated_by_name: string | null;
  /** Productos cuyo costo sale de este (el kilo sale de la caja). */
  dependents: Array<{ id: string; name: string; code: string; unit: string; operation: SourceOperation; value: number }>;
}

type DbRow = {
  id: string;
  code: string;
  name: string;
  cost_unit: string | null;
  cost_divisor: string | null;
  cost: string | null;
  previous_cost: string | null;
  note: string | null;
  updated_at: Date | null;
  updated_by_name: string | null;
};

/** Cambio de costo numerado: la v1 es el primer costo que se capturó del producto. */
export interface PurchaseCostVersion {
  version: number;
  cost: number;
  /** Costo que reemplazó; `null` en la v1. */
  previous_cost: number | null;
  note: string | null;
  created_at: Date;
  created_by_name: string | null;
}

const HISTORY_SIZE = 200;
const FROM_SQL = `
  FROM products p
  LEFT JOIN price_update_product_rules r ON r.product_id = p.id AND r.tenant_id = p.tenant_id
  LEFT JOIN price_update_purchase_costs c ON c.product_id = p.id AND c.tenant_id = p.tenant_id
  LEFT JOIN users u ON u.id = c.updated_by
  WHERE p.tenant_id = ? AND p.is_active = 1 AND r.source_product_id IS NULL`;
const ROW_SQL = `
  SELECT p.id, COALESCE(NULLIF(TRIM(p.external_sku), ''), p.sku) AS code, p.name,
         r.cost_unit, r.cost_divisor, c.cost, c.previous_cost, c.note, c.updated_at,
         NULLIF(TRIM(CONCAT(IFNULL(u.first_name, ''), ' ', IFNULL(u.last_name, ''))), '') AS updated_by_name
  ${FROM_SQL}`;
const FILTER_SQL = {
  all: '',
  recent: 'AND c.updated_at >= NOW() - INTERVAL 1 DAY',
  up: 'AND c.cost > c.previous_cost',
  down: 'AND c.cost < c.previous_cost',
  missing: 'AND c.cost IS NULL',
} as const;

/**
 * Costos de Compras: una sola lista viva con el último costo de cada producto activo.
 * Guardar aquí no mueve precios ni versiones; cada borrador copia el costo cuando se le pide.
 */
@Injectable()
export class PurchaseCostService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly data: PriceUpdateDataService,
    private readonly rules: PriceRuleService,
  ) {}

  async list(tenantId: string, query: QueryPurchaseCostsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 40;
    const params: unknown[] = [tenantId];
    let where: string = FILTER_SQL[query.filter ?? 'all'];
    const search = query.search?.trim();
    if (search) {
      const term = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
      where += ` AND (p.name LIKE ? ESCAPE '\\\\' OR p.sku LIKE ? ESCAPE '\\\\' OR IFNULL(p.external_sku, '') LIKE ? ESCAPE '\\\\')`;
      params.push(term, term, term);
    }
    const [rows, totals, statRows] = await Promise.all([
      this.dataSource.query(`${ROW_SQL} ${where} ORDER BY p.name, p.id LIMIT ? OFFSET ?`, [
        ...params,
        limit,
        (page - 1) * limit,
      ]) as Promise<DbRow[]>,
      this.dataSource.query(`SELECT COUNT(*) AS total ${FROM_SQL} ${where}`, params) as Promise<
        Array<{ total: string }>
      >,
      this.dataSource.query(
        `SELECT COUNT(*) AS products,
                SUM(c.updated_at >= NOW() - INTERVAL 1 DAY) AS recent,
                SUM(c.cost > c.previous_cost) AS up,
                SUM(c.cost < c.previous_cost) AS down,
                SUM(c.cost IS NULL) AS missing ${FROM_SQL}`,
        [tenantId],
      ) as Promise<Array<Record<string, string | null>>>,
    ]);
    const stats = statRows[0] ?? {};
    return {
      data: await this.hydrate(tenantId, rows),
      meta: { page, limit, total: Number(totals[0]?.total ?? 0) },
      stats: {
        products: Number(stats.products ?? 0),
        recent: Number(stats.recent ?? 0),
        up: Number(stats.up ?? 0),
        down: Number(stats.down ?? 0),
        missing: Number(stats.missing ?? 0),
      },
    };
  }

  /** Versiones del costo de un producto, la más reciente primero. */
  async history(tenantId: string, productId: string): Promise<PurchaseCostVersion[]> {
    const rows: Array<
      Omit<PurchaseCostVersion, 'version' | 'cost' | 'previous_cost'> & {
        version: string;
        cost: string;
        previous_cost: string | null;
      }
    > =
      await this.dataSource.query(
        `SELECT ROW_NUMBER() OVER (ORDER BY l.created_at, l.id) AS version,
                LAG(l.cost) OVER (ORDER BY l.created_at, l.id) AS previous_cost,
                l.cost, l.note, l.created_at,
                NULLIF(TRIM(CONCAT(IFNULL(u.first_name, ''), ' ', IFNULL(u.last_name, ''))), '') AS created_by_name
         FROM price_update_purchase_cost_logs l
         LEFT JOIN users u ON u.id = l.created_by
         WHERE l.tenant_id = ? AND l.product_id = ?
         ORDER BY version DESC
         LIMIT ${HISTORY_SIZE}`,
        [tenantId, productId],
      );
    return rows.map((row) => ({
      ...row,
      version: Number(row.version),
      cost: Number(row.cost),
      previous_cost: row.previous_cost == null ? null : Number(row.previous_cost),
    }));
  }

  async save(
    tenantId: string,
    userId: string | null,
    productId: string,
    dto: SavePurchaseCostDto,
  ): Promise<PurchaseCostRow> {
    const cost = roundUnitAmount(dto.cost);
    await this.dataSource.transaction(async (manager) => {
      const products: Array<{ id: string }> = await manager.query(
        `SELECT id FROM products WHERE id = ? AND tenant_id = ? FOR UPDATE`,
        [productId, tenantId],
      );
      if (!products.length) throw new NotFoundException('El producto no existe.');
      const rule = (await this.rules.load(tenantId, { productIds: [productId] }, manager)).get(productId);
      if (rule?.source) {
        throw new BadRequestException(`El costo de este producto sale de ${rule.source.name} (${rule.source.code}).`);
      }

      const [saved]: Array<{ cost: string; note: string | null }> = await manager.query(
        `SELECT cost, note FROM price_update_purchase_costs WHERE tenant_id = ? AND product_id = ?`,
        [tenantId, productId],
      );
      const note = dto.note === undefined ? (saved?.note ?? null) : dto.note?.trim() || null;
      // Cada cambio de costo o de nota es una versión; guardar lo mismo no crea otra.
      if (saved && Number(saved.cost) === cost && (saved.note ?? null) === note) return;
      const now = new Date();
      // `previous_cost` se asigna antes que `cost`: guarda el que se reemplaza, no la recaptura del mismo.
      await manager.query(
        `INSERT INTO price_update_purchase_costs
           (id, tenant_id, product_id, cost, previous_cost, note, updated_by, updated_at)
         VALUES (?, ?, ?, ?, NULL, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           previous_cost = IF(cost = VALUES(cost), previous_cost, cost),
           cost = VALUES(cost), note = VALUES(note),
           updated_by = VALUES(updated_by), updated_at = VALUES(updated_at)`,
        [randomUUID(), tenantId, productId, cost, note, userId, now],
      );
      await manager.query(
        `INSERT INTO price_update_purchase_cost_logs (id, tenant_id, product_id, cost, note, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [randomUUID(), tenantId, productId, cost, note, userId, now],
      );
    });

    const rows: DbRow[] = await this.dataSource.query(`${ROW_SQL} AND p.id = ?`, [tenantId, productId]);
    const [row] = await this.hydrate(tenantId, rows);
    if (!row) throw new NotFoundException('El producto está inactivo.');
    return row;
  }

  private async hydrate(tenantId: string, rows: DbRow[]): Promise<PurchaseCostRow[]> {
    if (!rows.length) return [];
    const ids = rows.map((row) => row.id);
    const linked = [...(await this.rules.load(tenantId, { sourceIds: ids })).values()];
    const linkedIds = linked.map((rule) => rule.product_id);
    const uoms = await this.data.loadUoms([...ids, ...linkedIds]);
    const names: Array<{ id: string; name: string; code: string }> = linkedIds.length
      ? await this.dataSource.query(
          `SELECT id, name, COALESCE(NULLIF(TRIM(external_sku), ''), sku) AS code FROM products WHERE id IN (?)`,
          [linkedIds],
        )
      : [];
    const nameById = new Map(names.map((item) => [item.id, item]));
    const unitOf = (id: string) => uoms.get(id)?.[0]?.name ?? '';
    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      unit: unitOf(row.id),
      cost_unit: row.cost_unit,
      cost_divisor: Number(row.cost_divisor ?? 1) || 1,
      cost: row.cost == null ? null : Number(row.cost),
      previous_cost: row.previous_cost == null ? null : Number(row.previous_cost),
      note: row.note,
      updated_at: row.updated_at,
      updated_by_name: row.updated_by_name,
      dependents: linked.flatMap((rule) => {
        const product = nameById.get(rule.product_id);
        if (!product || rule.source?.product_id !== row.id) return [];
        return [{ ...product, unit: unitOf(product.id), operation: rule.source.operation, value: rule.source.value }];
      }),
    }));
  }
}
