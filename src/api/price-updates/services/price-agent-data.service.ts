import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PLAIN_COST_RULE, costOwnerOf, purchaseCostOf } from '../utils/price-rule.util';
import {
  CostTrendView,
  PriceAdvice,
  advisePrice,
  costTrend,
  isCostUnitSuspect,
  marginOver,
  unitCost,
} from '../utils/price-advice.util';
import { jsonIds, scheduledStamp } from './price-list-versions.service';
import { PriceRuleService, ProductPriceRule } from './price-rule.service';
import { PriceListView, PriceUpdateDataService, ProductUomView, PurchaseCost } from './price-update-data.service';

export interface AgentPriceCell {
  list: PriceListView;
  uom: ProductUomView;
  /** Precio en uso (el que toman ventas y cotizaciones); null = sin precio. */
  price: number | null;
  /** Precio en el borrador que tiene esa lista. */
  draft_price: number | null;
  unit_cost: number | null;
  /** Ganancia sobre el costo con el precio en uso, en %. */
  margin: number | null;
  advice: PriceAdvice | null;
  /** El costo parece capturado en otra presentación (bulto contra kilo). */
  cost_suspect: boolean;
}

export interface AgentProduct {
  id: string;
  code: string;
  name: string;
  rule: ProductPriceRule | null;
  uoms: ProductUomView[];
  /** Producto donde Compras captura el costo (la caja, si este es el kilo). */
  cost_product_id: string;
  /** Costo de hoy por presentación: el de Compras o, si no hay, el de la última orden recibida. */
  cost: { amount: number; source: 'compras' | 'orden_recibida'; at: Date | string; note: string | null } | null;
  /** Costo con el que se puso el precio de hoy. */
  previous_cost: number | null;
  trend: CostTrendView;
  purchases: PurchaseCost[];
  cells: AgentPriceCell[];
}

export interface AgentVersion {
  id: string;
  name: string;
  status: string;
  price_list_ids: string[];
  /** Fecha y hora de Tijuana en que se publica solo; null = no está programado. */
  scheduled_for: string | null;
}

/** Junta precios, costos, compras y margen de los productos para el agente de precios. */
@Injectable()
export class PriceAgentDataService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly data: PriceUpdateDataService,
    private readonly rules: PriceRuleService,
  ) {}

  async search(tenantId: string, search: string, limit = 15): Promise<Array<{ id: string; code: string; name: string }>> {
    const words = search.split(/\s+/).filter(Boolean).slice(0, 6);
    if (!words.length) return [];
    const code = `COALESCE(NULLIF(TRIM(external_sku), ''), sku)`;
    const exact = await this.dataSource.query(
      `SELECT id, ${code} AS code, name FROM products
       WHERE tenant_id = ? AND is_active = 1 AND (id = ? OR sku = ? OR external_sku = ? OR name = ?) LIMIT 2`,
      [tenantId, search, search, search, search],
    );
    if (exact.length === 1) return exact;
    const likes = words.map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`);
    return this.dataSource.query(
      `SELECT id, ${code} AS code, name FROM products
       WHERE tenant_id = ? AND is_active = 1
         AND ${words.map(() => `CONCAT_WS(' ', name, sku, external_sku) LIKE ?`).join(' AND ')}
       ORDER BY (name LIKE ?) DESC, CHAR_LENGTH(name), name LIMIT ?`,
      [tenantId, ...likes, `${search.replace(/[\\%_]/g, '\\$&')}%`, limit],
    );
  }

  /** Borradores abiertos y versiones vigentes, de la más nueva a la más vieja. */
  async versions(tenantId: string): Promise<{ drafts: AgentVersion[]; published: AgentVersion[] }> {
    const rows: Array<Omit<AgentVersion, 'scheduled_for'> & { price_list_ids: unknown; scheduled_at: string | null }> = await this.dataSource.query(
      `SELECT id, name, status, price_list_ids, scheduled_at FROM price_list_versions
       WHERE tenant_id = ? AND status IN ('draft', 'published') ORDER BY published_at DESC, number DESC`,
      [tenantId],
    );
    const versions = rows.map(({ scheduled_at, ...row }) => ({
      ...row,
      scheduled_for: row.status === 'draft' ? scheduledStamp(scheduled_at) : null,
      price_list_ids: jsonIds(row.price_list_ids),
    }));
    return {
      drafts: versions.filter((row) => row.status === 'draft'),
      published: versions.filter((row) => row.status === 'published'),
    };
  }

  /** Qué cambia al publicar un borrador. `signature` cambia con cualquier precio que se mueva. */
  async publishPreview(versionId: string): Promise<{ signature: string; big_changes: number }> {
    const [row]: Array<{ signature: string; big_changes: string | null }> = await this.dataSource.query(
      `SELECT CONCAT(COUNT(*), '-', COALESCE(BIT_XOR(CRC32(CONCAT(id, ':', price))), 0)) AS signature,
              SUM(previous_price > 0 AND ABS(price / previous_price - 1) > 0.2) AS big_changes
       FROM price_list_version_items WHERE version_id = ?`,
      [versionId],
    );
    return { signature: row.signature, big_changes: Number(row.big_changes ?? 0) };
  }

  /** `productIds` null = todo el catálogo activo. `margin` = margen que pidió el usuario, en lugar del guardado. */
  async load(
    tenantId: string,
    productIds: string[] | null,
    options: { margin?: number | null } = {},
  ): Promise<AgentProduct[]> {
    if (productIds && !productIds.length) return [];
    const filter = productIds ? 'AND p.id IN (?)' : '';
    const scope = productIds ? [tenantId, productIds] : [tenantId];
    const { drafts, published } = await this.versions(tenantId);
    const [products, prices, lists, live, rules, purchases, drafted, bases, logs, replaced] = await Promise.all([
      this.dataSource.query(
        `SELECT p.id, COALESCE(NULLIF(TRIM(p.external_sku), ''), p.sku) AS code, p.name, p.target_margin_percent
         FROM products p WHERE p.tenant_id = ? AND p.is_active = 1 ${filter} ORDER BY p.name, p.id`,
        scope,
      ) as Promise<Array<{ id: string; code: string; name: string; target_margin_percent: string | null }>>,
      this.dataSource.query(
        `SELECT pp.product_id, pp.price_list_id, pp.product_uom_id, pp.price
         FROM product_prices pp JOIN products p ON p.id = pp.product_id WHERE p.tenant_id = ? ${filter}`,
        scope,
      ) as Promise<PriceRow[]>,
      this.data.loadLists(tenantId, { activeOnly: true }),
      this.data.loadPurchaseCosts(tenantId),
      this.rules.load(tenantId),
      this.data.loadPurchases(tenantId, productIds),
      drafts.length
        ? (this.dataSource.query(
            `SELECT product_id, price_list_id, product_uom_id, price FROM price_list_version_items
             WHERE version_id IN (?) ${productIds ? 'AND product_id IN (?)' : ''}`,
            productIds ? [drafts.map((draft) => draft.id), productIds] : [drafts.map((draft) => draft.id)],
          ) as Promise<PriceRow[]>)
        : Promise.resolve([] as PriceRow[]),
      published.length
        ? (this.dataSource.query(
            // La más vieja primero: se queda el costo de la última publicada que trae el producto.
            `SELECT c.product_id, c.average_cost FROM price_list_version_costs c
             INNER JOIN price_list_versions v ON v.id = c.version_id
             WHERE c.version_id IN (?) AND c.average_cost > 0 ORDER BY v.published_at, v.number`,
            [published.map((version) => version.id)],
          ) as Promise<Array<{ product_id: string; average_cost: string }>>)
        : Promise.resolve([] as Array<{ product_id: string; average_cost: string }>),
      // Serie de costos de Compras, del más nuevo al más viejo.
      this.dataSource.query(
        `SELECT product_id, cost FROM (
           SELECT product_id, cost, ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY created_at DESC, id DESC) AS position
           FROM price_update_purchase_cost_logs WHERE tenant_id = ?
         ) logs WHERE position <= 6 ORDER BY product_id, position`,
        [tenantId],
      ) as Promise<Array<{ product_id: string; cost: string }>>,
      // El «anterior» de la pantalla de costos: los importados no tienen esa versión en el historial.
      this.dataSource.query(
        `SELECT product_id, previous_cost AS cost FROM price_update_purchase_costs WHERE tenant_id = ? AND previous_cost > 0`,
        [tenantId],
      ) as Promise<Array<{ product_id: string; cost: string }>>,
    ]);
    const uoms = await this.data.loadUoms(products.map((product) => product.id));
    const inUse = priceMap(prices);
    const inDraft = priceMap(drafted);
    const base = new Map(bases.map((row) => [row.product_id, Number(row.average_cost)]));
    const series = new Map<string, number[]>();
    for (const log of logs) series.set(log.product_id, [...(series.get(log.product_id) ?? []), Number(log.cost)]);
    for (const { product_id, cost } of replaced) {
      const known = series.get(product_id) ?? [];
      if (new Set(known).size === 1) series.set(product_id, [...known, Number(cost)]);
    }
    const sourceOf = (id: string) => rules.get(id)?.source;

    return products.map((product) => {
      const rule = rules.get(product.id) ?? null;
      const costRule = rule ?? PLAIN_COST_RULE;
      const units = uoms.get(product.id) ?? [];
      const baseFactor = units[0]?.factor ?? 1;
      const owner = costOwnerOf(product.id, sourceOf);
      const bought = purchases.get(product.id) ?? [];
      const purchase = purchaseCostOf(product.id, live, sourceOf);
      // Las órdenes traen el costo por unidad base; aquí se lleva a la presentación (la caja).
      const perPresentation = bought.map((item) => item.base_cost * costRule.cost_divisor);
      const cost: AgentProduct['cost'] = purchase
        ? { amount: purchase.cost, source: 'compras', at: purchase.at, note: live.get(owner)?.note ?? null }
        : bought.length
          ? { amount: perPresentation[0], source: 'orden_recibida', at: bought[0].purchased_at, note: null }
          : null;
      const trend = costTrend(purchase ? (series.get(owner) ?? []) : perPresentation);
      // Costo con el que se puso el precio de hoy: el de la lista vigente o el que Compras reemplazó.
      const earlier = purchase ? series.get(owner)?.find((value, index) => index > 0 && value !== series.get(owner)![0]) : perPresentation[1];
      const previous =
        base.get(product.id) ??
        (earlier != null && purchase ? purchaseCostOf(product.id, new Map([[owner, { cost: earlier, at: purchase.at }]]), sourceOf)?.cost : earlier) ??
        null;

      const cells = lists.flatMap((list) =>
        units.map((uom): AgentPriceCell => {
          const key = `${product.id}:${list.id}:${uom.id}`;
          const price = inUse.get(key) || null;
          const perUnit = cost ? unitCost(cost.amount, costRule, uom.factor, baseFactor) : null;
          return {
            list,
            uom,
            price,
            draft_price: inDraft.get(key) || null,
            unit_cost: perUnit,
            margin: price == null ? null : marginOver(price, perUnit),
            cost_suspect: isCostUnitSuspect(price, perUnit),
            advice: cost
              ? advisePrice({
                  cost: cost.amount,
                  previous_cost: previous,
                  current_price: price,
                  requested_margin: options.margin,
                  // Una lista que copia a otra usa el margen de la que copia.
                  product_margin: rule?.margins[rule.mirrors[list.id] ?? list.id],
                  list_margin: list.margin_percent,
                  target_margin: product.target_margin_percent == null ? null : Number(product.target_margin_percent),
                  rule: costRule,
                  uom_factor: uom.factor,
                  base_factor: baseFactor,
                  trend,
                })
              : null,
          };
        }),
      );
      return {
        id: product.id,
        code: product.code,
        name: product.name,
        rule,
        uoms: units,
        cost_product_id: owner,
        cost,
        previous_cost: previous,
        trend,
        purchases: bought,
        cells,
      };
    });
  }
}

type PriceRow = { product_id: string; price_list_id: string; product_uom_id: string; price: string };

const priceMap = (rows: PriceRow[]): Map<string, number> =>
  new Map(rows.map((row) => [`${row.product_id}:${row.price_list_id}:${row.product_uom_id}`, Number(row.price)]));
