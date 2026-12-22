import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager } from 'typeorm';
import {
  CostRule,
  PLAIN_COST_RULE,
  PriceRounding,
  SourceOperation,
  fromSource,
  priceFromCost,
} from '../utils/price-rule.util';
import { PriceListView, PriceUpdateDataService, ProductUomView } from './price-update-data.service';

export interface ProductPriceRule extends CostRule {
  product_id: string;
  cost_unit: string | null;
  margins: Record<string, number>;
  mirrors: Record<string, string>;
  source: {
    product_id: string;
    name: string;
    code: string;
    operation: SourceOperation;
    value: number;
  } | null;
}

export interface RuleChanges {
  cost_unit?: string | null;
  cost_divisor?: number;
  source_value?: number;
  margins?: Array<{ price_list_id: string; margin_percent: number | null }>;
}

export interface PriceWrite {
  product_id: string;
  price_list_id: string;
  product_uom_id: string;
  price: number;
}

type Queryable = DataSource | EntityManager;
type RuleRow = {
  product_id: string;
  cost_unit: string | null;
  cost_divisor: string | number;
  rounding: PriceRounding;
  margins: unknown;
  mirrors: unknown;
  source_product_id: string | null;
  source_operation: SourceOperation | null;
  source_value: string | number | null;
  source_name: string | null;
  source_code: string | null;
};

/** Un producto puede depender de otro que a su vez depende de otro (caja → kilo → pelada). */
const MAX_DEPTH = 5;

/** Reglas de precio por producto y el recálculo de los productos que dependen de otro. */
@Injectable()
export class PriceRuleService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly data: PriceUpdateDataService,
  ) {}

  /** Reglas de la organización: todas, las de unos productos o las que dependen de unos productos. */
  async load(
    tenantId: string,
    filter: { productIds?: string[]; sourceIds?: string[] } = {},
    db: Queryable = this.dataSource,
  ): Promise<Map<string, ProductPriceRule>> {
    const where = ['r.tenant_id = ?'];
    const params: unknown[] = [tenantId];
    if (filter.productIds) {
      if (!filter.productIds.length) return new Map();
      where.push('r.product_id IN (?)');
      params.push(filter.productIds);
    }
    if (filter.sourceIds) {
      if (!filter.sourceIds.length) return new Map();
      where.push('r.source_product_id IN (?)');
      params.push(filter.sourceIds);
    }
    const rows: RuleRow[] = await db.query(
      `SELECT r.product_id, r.cost_unit, r.cost_divisor, r.rounding, r.margins, r.mirrors,
              r.source_product_id, r.source_operation, r.source_value,
              s.name AS source_name, COALESCE(NULLIF(TRIM(s.external_sku), ''), s.sku) AS source_code
       FROM price_update_product_rules r
       LEFT JOIN products s ON s.id = r.source_product_id AND s.tenant_id = r.tenant_id
       WHERE ${where.join(' AND ')}`,
      params,
    );
    return new Map(rows.map((row) => [row.product_id, toRule(row)]));
  }

  async save(
    manager: EntityManager,
    tenantId: string,
    productId: string,
    current: ProductPriceRule | null,
    changes: RuleChanges,
  ): Promise<ProductPriceRule> {
    const rule: ProductPriceRule = current
      ? { ...current, margins: { ...current.margins } }
      : { product_id: productId, cost_unit: null, cost_divisor: 1, rounding: 'cost_unit', margins: {}, mirrors: {}, source: null };
    if (changes.cost_unit !== undefined) rule.cost_unit = changes.cost_unit?.trim() || null;
    if (changes.cost_divisor !== undefined) rule.cost_divisor = changes.cost_divisor;
    if (changes.source_value !== undefined && rule.source) {
      rule.source = { ...rule.source, value: changes.source_value };
    }
    for (const margin of changes.margins ?? []) {
      if (margin.margin_percent == null) delete rule.margins[margin.price_list_id];
      else rule.margins[margin.price_list_id] = margin.margin_percent;
    }
    await manager.query(
      `INSERT INTO price_update_product_rules
         (id, tenant_id, product_id, cost_unit, cost_divisor, rounding, margins, mirrors)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         cost_unit = VALUES(cost_unit), cost_divisor = VALUES(cost_divisor), margins = VALUES(margins),
         source_value = IF(source_product_id IS NULL, NULL, COALESCE(?, source_value))`,
      [
        randomUUID(),
        tenantId,
        productId,
        rule.cost_unit,
        rule.cost_divisor,
        rule.rounding,
        JSON.stringify(rule.margins),
        JSON.stringify(rule.mirrors),
        rule.source?.value ?? null,
      ],
    );
    return rule;
  }

  /** Precios por margen de un producto en las listas indicadas (margen del producto o, si no hay, el de la lista). */
  marginWrites(
    productId: string,
    cost: number,
    rule: ProductPriceRule | null,
    lists: PriceListView[],
    uoms: ProductUomView[],
  ): PriceWrite[] {
    if (rule?.source) return [];
    const writes: PriceWrite[] = [];
    for (const list of lists) {
      if (rule?.mirrors[list.id]) continue;
      const margin = rule?.margins[list.id] ?? list.margin_percent;
      if (margin == null) continue;
      for (const uom of uoms) {
        writes.push({
          product_id: productId,
          price_list_id: list.id,
          product_uom_id: uom.id,
          price: priceFromCost(cost, margin, rule ?? PLAIN_COST_RULE, uom.factor, uoms[0]?.factor ?? 1),
        });
      }
    }
    return writes;
  }

  /** Listas que copian de otra: reciben el precio nuevo, salvo las capturadas a mano en `fixed`. */
  withMirrors(
    writes: PriceWrite[],
    rule: ProductPriceRule | null,
    allowed: ReadonlySet<string>,
    fixed: ReadonlySet<string> = new Set(),
  ): PriceWrite[] {
    const mirrors = Object.entries(rule?.mirrors ?? {});
    if (!mirrors.length) return writes;
    const result = new Map(writes.map((write) => [writeKey(write), write]));
    for (const [target, source] of mirrors) {
      if (!allowed.has(target)) continue;
      for (const write of writes) {
        if (write.price_list_id !== source) continue;
        const copy = { ...write, price_list_id: target };
        if (!fixed.has(writeKey(copy))) result.set(writeKey(copy), copy);
      }
    }
    return [...result.values()];
  }

  /**
   * Lleva los precios y costos recién escritos a los productos que dependen de ellos.
   * El precio sale de la unidad más grande del producto origen (la caja).
   */
  async cascade(
    manager: EntityManager,
    tenantId: string,
    versionId: string,
    allowed: ReadonlySet<string>,
    seedWrites: PriceWrite[],
    seedCosts: Map<string, number>,
  ): Promise<{ writes: PriceWrite[]; costs: Map<string, number> }> {
    const all: PriceWrite[] = [];
    const allCosts = new Map<string, number>();
    const seen = new Set<string>([...seedWrites.map((write) => write.product_id), ...seedCosts.keys()]);
    let writes = seedWrites;
    let costs = seedCosts;

    for (let depth = 0; depth < MAX_DEPTH; depth += 1) {
      const sources = [...new Set([...writes.map((write) => write.product_id), ...costs.keys()])];
      const rules = [...(await this.load(tenantId, { sourceIds: sources }, manager)).values()].filter(
        (rule) => !seen.has(rule.product_id),
      );
      if (!rules.length) break;
      const ids = rules.map((rule) => rule.product_id);
      const present: Array<{ product_id: string }> = await manager.query(
        `SELECT product_id FROM price_list_version_costs WHERE version_id = ? AND product_id IN (?)`,
        [versionId, ids],
      );
      const inVersion = new Set(present.map((row) => row.product_id));
      const uoms = await this.data.loadUoms([...new Set([...sources, ...ids])], manager);

      const nextWrites: PriceWrite[] = [];
      const nextCosts = new Map<string, number>();
      for (const rule of rules) {
        seen.add(rule.product_id);
        const source = rule.source;
        if (!source || !inVersion.has(rule.product_id)) continue;
        const cost = costs.get(source.product_id);
        // Un recargo fijo (+6) es de precio, no de costo.
        if (cost != null) {
          nextCosts.set(
            rule.product_id,
            source.operation === 'add' ? cost : fromSource(cost, source.operation, source.value),
          );
        }
        const sourceUom = largestUom(uoms.get(source.product_id) ?? []);
        const own = uoms.get(rule.product_id) ?? [];
        const baseFactor = own[0]?.factor ?? 1;
        const derived: PriceWrite[] = [];
        for (const write of writes) {
          if (write.product_id !== source.product_id || write.product_uom_id !== sourceUom?.id) continue;
          const price = fromSource(write.price, source.operation, source.value);
          for (const uom of own) {
            derived.push({
              product_id: rule.product_id,
              price_list_id: write.price_list_id,
              product_uom_id: uom.id,
              price: Number((price * (uom.factor / baseFactor)).toFixed(4)),
            });
          }
        }
        nextWrites.push(...this.withMirrors(derived, rule, allowed));
      }
      all.push(...nextWrites);
      for (const [id, cost] of nextCosts) allCosts.set(id, cost);
      writes = nextWrites;
      costs = nextCosts;
    }
    return { writes: all, costs: allCosts };
  }
}

export function writeKey(write: Pick<PriceWrite, 'product_id' | 'price_list_id' | 'product_uom_id'>): string {
  return `${write.product_id}:${write.price_list_id}:${write.product_uom_id}`;
}

export function largestUom(uoms: ProductUomView[]): ProductUomView | null {
  return uoms.reduce<ProductUomView | null>(
    (largest, uom) => (!largest || uom.factor > largest.factor ? uom : largest),
    null,
  );
}

function toRule(row: RuleRow): ProductPriceRule {
  return {
    product_id: row.product_id,
    cost_unit: row.cost_unit,
    cost_divisor: Number(row.cost_divisor) || 1,
    rounding: row.rounding,
    margins: jsonObject<number>(row.margins),
    mirrors: jsonObject<string>(row.mirrors),
    source:
      row.source_product_id && row.source_operation && row.source_name != null
        ? {
            product_id: row.source_product_id,
            name: row.source_name,
            code: row.source_code ?? '',
            operation: row.source_operation,
            value: Number(row.source_value) || 0,
          }
        : null,
  };
}

function jsonObject<T>(value: unknown): Record<string, T> {
  const parsed = typeof value === 'string' && value ? JSON.parse(value) : value;
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, T>) : {};
}
