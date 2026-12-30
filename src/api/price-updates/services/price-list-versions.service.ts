import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager } from 'typeorm';
import { PriceListService } from '../../products/price-list.service';
import { roundUnitAmount } from '../../../common/utils/unit-amount.util';
import { loadTenantIepsEnabled } from '../../billing/utils/fiscal-tax-policy.util';
import {
  AddVersionListDto,
  ApplyMarginsDto,
  CreatePriceListVersionDto,
  PublishPriceListVersionDto,
  QueryPriceListVersionsDto,
  QueryVersionSheetDto,
  UpdatePriceListVersionDto,
  UpdateVersionListDto,
  UpdateVersionRowDto,
} from '../dto/price-list-version.dto';
import { costOwnerOf, fromSource, purchaseCostOf } from '../utils/price-rule.util';
import { effectiveInstant, effectiveText, localStamp, sqlUtc } from '../utils/effective-date.util';
import { automaticBaseCost } from '../utils/price-update.util';
import { PriceRuleService, PriceWrite, ProductPriceRule, largestUom, writeKey } from './price-rule.service';
import {
  PriceListView,
  PriceUpdateDataService,
  ProductUomView,
  PurchaseCost,
  UOMS_PER_PRODUCT,
  asDateText,
} from './price-update-data.service';
import { PurchaseCostService, PurchaseCostVersion } from './purchase-cost.service';

export type VersionStatus = 'draft' | 'published' | 'superseded';
/** Estado que ve el usuario: publicada con vigencia vencida = "expired"; borrador con hora para publicarse = "scheduled". */
export type VersionDisplayStatus = 'draft' | 'scheduled' | 'active' | 'expired' | 'superseded';

export interface VersionSummary {
  id: string;
  number: number;
  name: string;
  status: VersionStatus;
  display_status: VersionDisplayStatus;
  valid_from: string | null;
  /** Hora de Tijuana (HH:mm); null = al empezar el día. */
  valid_from_time: string | null;
  valid_to: string | null;
  /** Fecha y hora de Tijuana (AAAA-MM-DDTHH:mm) en que se publica solo; null = no está programado. */
  scheduled_for: string | null;
  /** Ya pasó su hora y no se ha podido publicar. */
  schedule_late: boolean;
  scheduled_by_name: string | null;
  notes: string | null;
  price_list_ids: string[];
  editable_list_ids: string[];
  product_count: number;
  changed_prices: number;
  changed_products: number;
  cost_changed: number;
  send_count: number;
  customers_sent: number;
  base_version: { id: string; name: string; number: number } | null;
  created_at: string;
  created_by_name: string | null;
  published_at: string | null;
  published_by_name: string | null;
  superseded_at: string | null;
}

export interface VersionRef {
  id: string;
  name: string;
}

/** Borrador que tiene una lista. */
export interface DraftRef extends VersionRef {
  /** Fecha y hora de Tijuana en que se publica solo; null = no está programado. */
  scheduled_for: string | null;
}

export interface VersionListView extends PriceListView {
  editable: boolean;
  price_count: number;
  changed_count: number;
  /** Productos con margen propio en esta lista (o que copian el precio de otra). */
  product_margins: number;
}

export interface VersionDetail {
  version: VersionSummary;
  lists: VersionListView[];
  /** Listas activas que no están en el borrador. `draft` = ya están en otro y no se pueden agregar. */
  available_lists: Array<PriceListView & { draft: DraftRef | null }>;
  stats: {
    products: number;
    cost_changed: number;
    /** Subió / bajó el costo base contra la vigente; si no cambió, la última compra contra la anterior. */
    cost_up: number;
    cost_down: number;
    price_changed: number;
    no_purchase: number;
    no_price: number;
    /** Productos con un costo de Compras más nuevo que el del borrador. En lo publicado siempre es 0. */
    cost_pending: number;
  };
}

export interface VersionPriceView {
  price_list_id: string;
  product_uom_id: string;
  price: number;
  previous_price: number | null;
}

/** Precio que hoy tiene el producto en el catálogo (product_prices), para comparar. */
interface CurrentPriceView {
  price_list_id: string;
  product_uom_id: string;
  price: number;
}

export interface VersionRowView {
  id: string;
  sku: string;
  code: string;
  name: string;
  is_active: boolean;
  uoms: ProductUomView[];
  cost_1: number | null;
  cost_2: number | null;
  average_cost: number | null;
  average_is_manual: boolean;
  previous_average_cost: number | null;
  current_prices?: CurrentPriceView[];
  cost_change_pct: number | null;
  /** Nota de quien pone los precios. La de Compras viene en `purchase_entry`. */
  note: string | null;
  /** Cómo se calcula este producto. `null` = margen de la lista sobre la unidad base. */
  rule: Omit<ProductPriceRule, 'product_id'> | null;
  /** Productos cuyo precio sale de este. */
  dependents: Array<{ id: string; name: string; code: string }>;
  /** Costo de Compras en esta versión (el suyo o el de su origen ya convertido). */
  purchase_cost: { cost: number; updated_at: Date | null } | null;
  /**
   * Versión del costo de Compras que usa esta lista (v3 · fecha · quién · nota). `product_id` y `cost` son del
   * producto donde se captura: en el kilo, los de su caja.
   */
  purchase_entry: PurchaseEntry | null;
  /**
   * Compras cambió el costo después de traerlo al borrador. `product_id` es el producto donde se captura
   * (la caja, si este es el kilo). Siempre `null` en lo publicado.
   */
  pending_cost: { product_id: string; cost: number; updated_at: Date } | null;
  /** Costo del producto del que sale este: 280 por caja. */
  source_cost: { cost: number | null; purchase_cost: number | null; unit: string } | null;
  purchase_1: { folio: string; purchased_at: string } | null;
  purchase_2: { folio: string; purchased_at: string } | null;
  prices: VersionPriceView[];
}

type VersionRecord = {
  id: string;
  tenant_id: string;
  number: number;
  name: string;
  status: VersionStatus;
  valid_from: string | null;
  valid_from_time: string | null;
  valid_to: string | null;
  /** UTC. */
  scheduled_at: string | null;
  notes: string | null;
  price_list_ids: unknown;
  editable_list_ids: unknown;
  base_version_id: string | null;
};

/** Borrador programado al que ya le llegó su hora. */
export interface DueVersion {
  id: string;
  tenant_id: string;
}

/** Lo que se guarda al publicar. */
interface PublishTerms {
  validFrom: string;
  time: string | null;
  validTo: string | null;
  userId: string | null;
}

type CostRecord = {
  product_id: string;
  cost_1: string | null;
  cost_2: string | null;
  average_cost: string | null;
  average_is_manual: number | boolean;
  previous_average_cost: string | null;
  note: string | null;
  purchase_cost: string | null;
  purchase_cost_at: Date | null;
  purchase_1_folio: string | null;
  purchase_1_at: string | Date | null;
  purchase_2_folio: string | null;
  purchase_2_at: string | Date | null;
};

/** Costo de Compras que se trae al borrador. */
interface PurchaseCostChange {
  cost: number;
  at: Date;
}

export interface PurchaseEntry {
  product_id: string;
  version: number;
  /** Cuántas versiones tiene el producto. */
  versions: number;
  cost: number;
  note: string | null;
  updated_at: Date;
  updated_by_name: string | null;
}

/** Precios de un producto en una lista ya publicada. */
export interface PublishedPrices {
  id: string;
  name: string;
  published_at: Date | null;
  prices: Array<{ price_list_id: string; product_uom_id: string; price: number }>;
}

export interface CurrentVersion extends VersionRef {
  number: number;
  status: VersionStatus;
  valid_from: string | null;
  valid_to: string | null;
  published_at: string | null;
}

/** Producto que aún no está en el borrador (para agregarlo). */
export interface VersionProductOption {
  id: string;
  code: string;
  name: string;
}

/** Costo con el que se publicó cada producto, por lista: el de la última versión publicada que la incluye. */
type PublishedCosts = Map<string, Map<string, number>>;

const ALL_LISTS = 'all';
const PRICE_HISTORY_SIZE = 12;
const COST_EPSILON = 0.0001;
const CHUNK = 400;
/** El costo vivo de Compras es otro que el copiado en la versión. Los que salen de otro producto siguen a su origen. */
const COST_PENDING_SQL = `EXISTS (
  SELECT 1 FROM price_update_purchase_costs live
  LEFT JOIN price_update_product_rules lr ON lr.product_id = live.product_id AND lr.tenant_id = live.tenant_id
  WHERE live.product_id = c.product_id AND lr.source_product_id IS NULL
    AND (c.purchase_cost IS NULL OR ABS(live.cost - c.purchase_cost) > ${COST_EPSILON}))`;
/** Cambio del costo: contra el base vigente y, si no se movió, entre las dos últimas compras. */
const COST_TREND_SQL = `(CASE
  WHEN c.previous_average_cost IS NOT NULL AND c.average_cost IS NOT NULL
    AND ABS(c.average_cost - c.previous_average_cost) > ${COST_EPSILON}
    THEN c.average_cost - c.previous_average_cost
  ELSE c.cost_1 - c.cost_2 END)`;

/**
 * Versiones de listas de precio.
 *
 * Una versión trae solo las listas elegidas y los productos con precio en ellas. Puede haber varios borradores,
 * pero una lista está en uno a la vez. El borrador copia los precios en uso y toma una foto de costos (dos últimas
 * compras y costo base, `average_cost`). Al publicar, los precios cambiados se escriben en `product_prices` (los que
 * usan ventas y cotizaciones); una versión queda reemplazada cuando otras más nuevas cubren todas sus listas.
 * Lo automático (márgenes, costos, listas espejo) nunca le pone precio a un producto en una lista donde no tenía.
 * Con fecha y hora futuras el borrador queda programado: sigue en `draft`, no se edita y `PriceListScheduleService`
 * lo publica a su hora.
 * El costo de Compras no entra solo: se copia al crear el borrador o al pedirlo (`refresh`, `pullCost`), y al
 * publicar esa copia queda fija.
 */
@Injectable()
export class PriceListVersionsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly data: PriceUpdateDataService,
    private readonly priceLists: PriceListService,
    private readonly rules: PriceRuleService,
    private readonly purchaseCosts: PurchaseCostService,
  ) {}

  // ---------------------------------------------------------------------------
  // Listado y detalle
  // ---------------------------------------------------------------------------

  async list(
    tenantId: string,
    query: QueryPriceListVersionsDto,
  ): Promise<{
    data: VersionSummary[];
    price_lists: Array<PriceListView & { product_count: number }>;
  }> {
    const params: unknown[] = [tenantId];
    let statusSql = '';
    if (query.status) {
      statusSql = 'AND v.status = ?';
      params.push(query.status);
    }
    const [data, priceLists, counts] = await Promise.all([
      this.summaryQuery(`v.tenant_id = ? ${statusSql}`, params),
      // Listas activas: con ellas se elige qué modificar al crear un borrador.
      this.data.loadLists(tenantId, { activeOnly: true }),
      this.data.countPricedProducts(tenantId),
    ]);
    return {
      data,
      price_lists: priceLists.map((list) => ({ ...list, product_count: counts.get(list.id) ?? 0 })),
    };
  }

  async detail(tenantId: string, versionId: string): Promise<VersionDetail> {
    const record = await this.findVersion(tenantId, versionId);
    const [summary] = await this.summaryQuery('v.id = ? AND v.tenant_id = ?', [
      versionId,
      tenantId,
    ]);
    const listIds = jsonIds(record.price_list_ids);
    const editable = new Set(this.editableIds(record));
    const lists = await this.data.loadLists(tenantId, { ids: listIds });

    const perList = (await this.dataSource.query(
      `SELECT price_list_id,
              SUM(CASE WHEN price > 0 THEN 1 ELSE 0 END) AS price_count,
              SUM(CASE WHEN previous_price IS NULL OR ABS(price - previous_price) > ${COST_EPSILON} THEN 1 ELSE 0 END) AS changed_count
       FROM price_list_version_items
       WHERE version_id = ?
       GROUP BY price_list_id`,
      [versionId],
    )) as Array<{ price_list_id: string; price_count: string; changed_count: string }>;
    const byList = new Map(perList.map((row) => [row.price_list_id, row]));

    const stats = await this.sheetStats(versionId, record.status === 'draft');
    const productMargins = new Map<string, number>();
    for (const rule of (await this.rules.load(tenantId)).values()) {
      if (rule.source) continue;
      for (const id of new Set([...Object.keys(rule.margins), ...Object.keys(rule.mirrors)])) {
        productMargins.set(id, (productMargins.get(id) ?? 0) + 1);
      }
    }
    let available: VersionDetail['available_lists'] = [];
    if (record.status === 'draft') {
      const taken = await this.draftsByList(tenantId);
      available = (await this.data.loadLists(tenantId, { activeOnly: true }))
        .filter((list) => !listIds.includes(list.id))
        .map((list) => ({ ...list, draft: taken.get(list.id) ?? null }));
    }

    return {
      version: summary,
      lists: lists.map((list) => ({
        ...list,
        editable: record.status === 'draft' && editable.has(list.id),
        price_count: Number(byList.get(list.id)?.price_count ?? 0),
        changed_count: Number(byList.get(list.id)?.changed_count ?? 0),
        product_margins: productMargins.get(list.id) ?? 0,
      })),
      available_lists: available,
      stats,
    };
  }

  // ---------------------------------------------------------------------------
  // Crear, editar y descartar borrador
  // ---------------------------------------------------------------------------

  async createDraft(
    tenantId: string,
    userId: string | null,
    dto: CreatePriceListVersionDto,
  ): Promise<VersionDetail> {
    const id = await this.dataSource.transaction(async (manager) => {
      await this.lockLists(manager, tenantId);
      const chosen = [...new Set(dto.editable_list_ids ?? [])];
      if (!chosen.length) throw new BadRequestException('Elige al menos una lista.');
      const lists = await this.data.loadLists(tenantId, { ids: chosen, activeOnly: true }, manager);
      if (lists.length !== chosen.length) {
        throw new BadRequestException('Una de las listas ya no existe o está inactiva. Vuelve a elegirlas.');
      }
      await this.assertListsFree(manager, tenantId, lists);
      const listIds = lists.map((list) => list.id);

      const validFrom = dto.valid_from ? dateOnly(dto.valid_from) : todayText();
      const validTo = dto.valid_to ? dateOnly(dto.valid_to) : addDays(validFrom, 6);
      assertRange(validFrom, validTo);

      const numberRows: Array<{ next: number | string }> = await manager.query(
        `SELECT COALESCE(MAX(number), 0) + 1 AS next FROM price_list_versions WHERE tenant_id = ?`,
        [tenantId],
      );
      const number = Number(numberRows[0]?.next ?? 1);
      const baseIds = await this.publishedVersionByList(manager, tenantId, listIds);
      const baseId = [...baseIds.values()][0] ?? null;
      const name = dto.name?.trim() || defaultVersionName(validFrom);
      const versionId = randomUUID();

      await manager.query(
        `INSERT INTO price_list_versions (
           id, tenant_id, number, name, status, valid_from, valid_from_time, valid_to, notes,
           price_list_ids, editable_list_ids, base_version_id, created_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          versionId,
          tenantId,
          number,
          name,
          validFrom,
          dto.valid_from_time || null,
          validTo,
          dto.notes?.trim() || null,
          JSON.stringify(listIds),
          JSON.stringify(listIds),
          baseId,
          userId,
        ],
      );

      await this.seedProducts(manager, tenantId, versionId, listIds);
      await this.seedItems(manager, versionId, listIds);
      await this.snapshotCosts(manager, tenantId, versionId, null);
      return versionId;
    });

    return this.detail(tenantId, id);
  }

  async update(
    tenantId: string,
    versionId: string,
    dto: UpdatePriceListVersionDto,
  ): Promise<VersionDetail> {
    const record = await this.findVersion(tenantId, versionId);
    const sets: string[] = [];
    const params: unknown[] = [];

    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (!name) throw new BadRequestException('El nombre no puede ir vacío.');
      sets.push('name = ?');
      params.push(name);
    }
    if (dto.notes !== undefined) {
      sets.push('notes = ?');
      params.push(dto.notes?.trim() || null);
    }

    // La vigencia solo se cambia en borrador.
    if (dto.valid_from !== undefined || dto.valid_from_time !== undefined || dto.valid_to !== undefined) {
      this.assertDraft(record);
      const from = dto.valid_from !== undefined ? nullableDate(dto.valid_from) : record.valid_from;
      const to = dto.valid_to !== undefined ? nullableDate(dto.valid_to) : record.valid_to;
      if (from && to) assertRange(dateOnly(from), dateOnly(to));
      const time = dto.valid_from_time !== undefined ? dto.valid_from_time : record.valid_from_time;
      sets.push('valid_from = ?', 'valid_from_time = ?', 'valid_to = ?');
      params.push(from ? dateOnly(from) : null, (from && time) || null, to ? dateOnly(to) : null);
    }
    if (sets.length) {
      await this.dataSource.query(
        `UPDATE price_list_versions SET ${sets.join(', ')}, updated_at = NOW() WHERE id = ?`,
        [...params, versionId],
      );
    }
    return this.detail(tenantId, versionId);
  }

  // ---------------------------------------------------------------------------
  // Listas del borrador (agregar, nombre y margen)
  // ---------------------------------------------------------------------------

  /** Agrega una lista activa existente o crea una nueva; entra al borrador como editable. */
  async addList(tenantId: string, versionId: string, dto: AddVersionListDto): Promise<VersionDetail> {
    const record = await this.findVersion(tenantId, versionId);
    this.assertDraft(record);

    let listId: string;
    if (dto.price_list_id) {
      const [list] = await this.data.loadLists(tenantId, { ids: [dto.price_list_id] });
      if (!list || !list.is_active) throw new NotFoundException('La lista no existe o está inactiva.');
      listId = list.id;
    } else {
      const name = dto.name?.trim();
      if (!name) throw new BadRequestException('Escribe el nombre de la lista.');
      const created = await this.priceLists.create(
        { name, margin_percent: dto.margin_percent ?? null },
        tenantId,
      );
      listId = created.id;
    }

    await this.dataSource.transaction(async (manager) => {
      await this.lockLists(manager, tenantId);
      await this.lockDraft(manager, versionId);
      await this.assertListsFree(manager, tenantId, await this.data.loadLists(tenantId, { ids: [listId] }, manager), versionId);
      const ids = await this.versionListIds(manager, versionId);
      if (ids.includes(listId)) return;
      await this.saveVersionLists(manager, versionId, [...ids, listId]);
      // Entran sus productos y precios en uso; los costos del resto del borrador no se mueven.
      const added = await this.seedProducts(manager, tenantId, versionId, [listId]);
      await this.seedItems(manager, versionId, [listId]);
      if (added.length) await this.snapshotCosts(manager, tenantId, versionId, added);
      await this.priceAddedList(manager, tenantId, versionId, listId, new Set(added));
    });
    return this.detail(tenantId, versionId);
  }

  /** Saca una lista del borrador, con sus precios y los productos que solo estaban por ella. Queda libre para otro. */
  async removeList(tenantId: string, versionId: string, listId: string): Promise<VersionDetail> {
    this.assertDraft(await this.findVersion(tenantId, versionId));
    await this.dataSource.transaction(async (manager) => {
      await this.lockDraft(manager, versionId);
      const ids = await this.versionListIds(manager, versionId);
      if (!ids.includes(listId)) throw new NotFoundException('La lista no está en este borrador.');
      if (ids.length === 1) {
        throw new BadRequestException('Es la única lista del borrador. Si ya no lo necesitas, descártalo.');
      }
      await this.saveVersionLists(manager, versionId, ids.filter((id) => id !== listId));
      const products: Array<{ product_id: string }> = await manager.query(
        `SELECT DISTINCT product_id FROM price_list_version_items WHERE version_id = ? AND price_list_id = ?`,
        [versionId, listId],
      );
      await manager.query(`DELETE FROM price_list_version_items WHERE version_id = ? AND price_list_id = ?`, [
        versionId,
        listId,
      ]);
      if (products.length) {
        await manager.query(
          `UPDATE price_list_version_costs c SET c.is_reference = 1
           WHERE c.version_id = ? AND c.product_id IN (?)
             AND NOT EXISTS (
               SELECT 1 FROM price_list_version_items i
               WHERE i.version_id = c.version_id AND i.product_id = c.product_id
             )`,
          [versionId, products.map((row) => row.product_id)],
        );
      }
      await this.syncReferences(manager, tenantId, versionId);
    });
    return this.detail(tenantId, versionId);
  }

  /** Productos activos que no están en el borrador, para agregarlos a una de sus listas. */
  async productOptions(tenantId: string, versionId: string, search: string): Promise<VersionProductOption[]> {
    this.assertDraft(await this.findVersion(tenantId, versionId));
    const words = search.split(/\s+/).filter(Boolean).slice(0, 6);
    if (!words.length) return [];
    return this.dataSource.query(
      `SELECT p.id, COALESCE(NULLIF(TRIM(p.external_sku), ''), p.sku) AS code, p.name
       FROM products p
       WHERE p.tenant_id = ? AND p.is_active = 1
         AND ${words.map(() => `CONCAT_WS(' ', p.name, p.sku, p.external_sku) LIKE ?`).join(' AND ')}
         AND NOT EXISTS (
           SELECT 1 FROM price_list_version_costs c
           WHERE c.version_id = ? AND c.product_id = p.id AND c.is_reference = 0
         )
       ORDER BY CHAR_LENGTH(p.name), p.name LIMIT 20`,
      [tenantId, ...words.map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`), versionId],
    );
  }

  /** Agrega al borrador un producto sin precio en sus listas; el precio se captura después. */
  async addProduct(tenantId: string, versionId: string, productId: string): Promise<VersionRowView> {
    await this.ensureProduct(tenantId, versionId, productId);
    return this.loadRow(tenantId, versionId, productId);
  }

  async ensureProduct(tenantId: string, versionId: string, productId: string): Promise<void> {
    this.assertDraft(await this.findVersion(tenantId, versionId));
    await this.dataSource.transaction(async (manager) => {
      await this.lockDraft(manager, versionId);
      const [visible]: Array<{ id: string }> = await manager.query(
        `SELECT id FROM price_list_version_costs WHERE version_id = ? AND product_id = ? AND is_reference = 0`,
        [versionId, productId],
      );
      if (visible) return;
      const [product]: Array<{ id: string }> = await manager.query(
        `SELECT id FROM products WHERE id = ? AND tenant_id = ? AND is_active = 1`,
        [productId, tenantId],
      );
      if (!product) throw new NotFoundException('El producto no existe o está inactivo.');
      const added = await this.includeProducts(manager, tenantId, versionId, [productId]);
      if (added.length) await this.snapshotCosts(manager, tenantId, versionId, added);
    });
  }

  /** Cambia nombre o margen; se guarda en la lista de precios (aplica a esta y a las siguientes versiones). */
  async updateList(
    tenantId: string,
    versionId: string,
    listId: string,
    dto: UpdateVersionListDto,
  ): Promise<VersionDetail> {
    const record = await this.findVersion(tenantId, versionId);
    this.assertDraft(record);
    if (!jsonIds(record.price_list_ids).includes(listId)) {
      throw new NotFoundException('La lista no está en este borrador.');
    }
    const changes: { name?: string; margin_percent?: number | null } = {};
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (!name) throw new BadRequestException('El nombre no puede ir vacío.');
      changes.name = name;
    }
    if (dto.margin_percent !== undefined) changes.margin_percent = dto.margin_percent;
    if (Object.keys(changes).length) await this.priceLists.update(listId, changes, tenantId);
    return this.detail(tenantId, versionId);
  }

  async discard(tenantId: string, versionId: string): Promise<{ deleted: true }> {
    const record = await this.findVersion(tenantId, versionId);
    this.assertDraft(record);
    await this.dataSource.transaction(async (manager) => {
      await this.lockDraft(manager, versionId);
      await manager.query(`DELETE FROM price_list_versions WHERE id = ?`, [versionId]);
    });
    return { deleted: true };
  }

  /**
   * Vuelve a leer las dos últimas compras (el costo base capturado a mano se respeta) y agrega
   * productos o precios que se dieron de alta después de crear el borrador.
   */
  async refresh(
    tenantId: string,
    versionId: string,
  ): Promise<{ detail: VersionDetail; added_products: number; added_prices: number }> {
    const record = await this.findVersion(tenantId, versionId);
    this.assertDraft(record);
    const counts = await this.dataSource.transaction(async (manager) => {
      await this.lockDraft(manager, versionId);
      const listIds = await this.versionListIds(manager, versionId);
      const added = await this.seedProducts(manager, tenantId, versionId, listIds);
      const addedPrices = await this.seedItems(manager, versionId, listIds);
      await this.snapshotCosts(manager, tenantId, versionId, null);
      return { addedProducts: added.length, addedPrices };
    });
    return {
      detail: await this.detail(tenantId, versionId),
      added_products: counts.addedProducts,
      added_prices: counts.addedPrices,
    };
  }

  // ---------------------------------------------------------------------------
  // Hoja
  // ---------------------------------------------------------------------------

  async sheet(
    tenantId: string,
    versionId: string,
    query: QueryVersionSheetDto,
  ): Promise<{ data: VersionRowView[]; meta: { page: number; limit: number; total: number } }> {
    const record = await this.findVersion(tenantId, versionId);
    const isDraft = record.status === 'draft';
    const page = query.page ?? 1;
    const limit = query.limit ?? 40;
    const { whereSql, params } = this.sheetWhere(versionId, query, isDraft);

    const countRows: Array<{ total: number | string }> = await this.dataSource.query(
      `SELECT COUNT(*) AS total
       FROM price_list_version_costs c
       INNER JOIN products p ON p.id = c.product_id
       WHERE ${whereSql}`,
      params,
    );
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await this.dataSource.query(
      `SELECT p.id, p.sku, p.external_sku, p.name, p.is_active,
              c.product_id, c.cost_1, c.cost_2, c.average_cost, c.average_is_manual,
              c.previous_average_cost, c.note, c.purchase_cost, c.purchase_cost_at, c.purchase_1_folio, c.purchase_1_at,
              c.purchase_2_folio, c.purchase_2_at
       FROM price_list_version_costs c
       INNER JOIN products p ON p.id = c.product_id
       WHERE ${whereSql}
       ORDER BY p.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit],
    )) as Array<
      CostRecord & {
        id: string;
        sku: string;
        external_sku: string | null;
        name: string;
        is_active: number | boolean;
      }
    >;

    const data = await this.hydrateRows(tenantId, versionId, rows, isDraft);
    return { data, meta: { page, limit, total } };
  }

  async updateRow(
    tenantId: string,
    versionId: string,
    productId: string,
    dto: UpdateVersionRowDto,
  ): Promise<VersionRowView> {
    const record = await this.findVersion(tenantId, versionId);
    this.assertDraft(record);
    const { note, prices, ...others } = dto;
    if (note === undefined && !prices?.length && Object.values(others).every((value) => value === undefined)) {
      throw new BadRequestException('Indica un costo o al menos un precio.');
    }
    const versionLists = new Set(jsonIds(record.price_list_ids));
    if (dto.margins?.some((margin) => !versionLists.has(margin.price_list_id))) {
      throw new BadRequestException('Esa lista no está en este borrador.');
    }

    await this.dataSource.transaction(async (manager) => {
      await this.lockDraft(manager, versionId);
      await this.writeRow(manager, tenantId, record, productId, dto);
    });
    return this.loadRow(tenantId, versionId, productId);
  }

  /** Trae al borrador el último costo de Compras de un producto y recalcula sus precios y los que dependen de él. */
  async pullCost(tenantId: string, versionId: string, productId: string): Promise<VersionRowView> {
    const record = await this.findVersion(tenantId, versionId);
    this.assertDraft(record);
    await this.dataSource.transaction(async (manager) => {
      await this.lockDraft(manager, versionId);
      const live = (await this.data.loadPurchaseCosts(tenantId, manager)).get(productId);
      if (!live) throw new BadRequestException('Compras no ha capturado el costo de este producto.');
      await this.writeRow(
        manager,
        tenantId,
        record,
        productId,
        { average_cost: live.cost },
        { cost: live.cost, at: live.at },
      );
    });
    return this.loadRow(tenantId, versionId, productId);
  }

  /** Escribe costo, regla y precios de un producto del borrador, y los que dependen de él. */
  private async writeRow(
    manager: EntityManager,
    tenantId: string,
    record: VersionRecord,
    productId: string,
    dto: UpdateVersionRowDto,
    purchase: PurchaseCostChange | null = null,
  ): Promise<void> {
    const versionId = record.id;
    const editable = new Set(this.editableIds(record));
    const ruleChanges = {
      cost_unit: dto.cost_unit,
      cost_divisor: dto.cost_divisor,
      source_value: dto.source_value,
      margins: dto.margins,
    };
    const touchesRule = Object.values(ruleChanges).some((value) => value !== undefined);
    const touchesCost =
      dto.average_cost !== undefined || dto.cost_1 !== undefined || dto.cost_2 !== undefined;
    const manual = dto.prices ?? [];

    const costRows: CostRecord[] = await manager.query(
      `SELECT * FROM price_list_version_costs WHERE version_id = ? AND product_id = ? FOR UPDATE`,
      [versionId, productId],
    );
    const cost = costRows[0];
    if (!cost) throw new NotFoundException('El producto no está en esta versión.');

    const beforeRule = (await this.rules.load(tenantId, { productIds: [productId] }, manager)).get(productId) ?? null;
    const rule = touchesRule
      ? await this.rules.save(manager, tenantId, productId, beforeRule, ruleChanges)
      : beforeRule;
    const divisor = rule?.cost_divisor ?? 1;
    if (dto.note !== undefined) {
      await manager.query(
        `UPDATE price_list_version_costs SET note = ? WHERE version_id = ? AND product_id = ?`,
        [dto.note?.trim() || null, versionId, productId],
      );
    }

    const before = toNumber(cost.average_cost);
    let average = before;
    if (touchesCost) {
      if (rule?.source && dto.average_cost !== undefined) {
        throw new BadRequestException(`El costo de este producto sale de ${rule.source.name}.`);
      }
      const cost1 = dto.cost_1 !== undefined ? nullableAmount(dto.cost_1) : toNumber(cost.cost_1);
      const cost2 = dto.cost_2 !== undefined ? nullableAmount(dto.cost_2) : toNumber(cost.cost_2);
      const purchaseCost = purchase?.cost ?? toNumber(cost.purchase_cost);
      const automatic = purchaseCost ?? automaticBaseCost(
        toNumber(cost.previous_average_cost),
        perPresentation(cost1, divisor),
        perPresentation(cost2, divisor),
      );
      let averageManual = isTrue(cost.average_is_manual);
      if (dto.average_cost != null) {
        average = roundUnitAmount(dto.average_cost);
        averageManual = purchaseCost == null || Math.abs(average - purchaseCost) > COST_EPSILON;
      } else {
        if (dto.average_cost === null) averageManual = false;
        if (!averageManual) average = automatic;
      }

      await manager.query(
        `UPDATE price_list_version_costs
         SET cost_1 = ?, cost_2 = ?, average_cost = ?, average_is_manual = ?,
             purchase_cost = ?, purchase_cost_at = COALESCE(?, purchase_cost_at)
         WHERE version_id = ? AND product_id = ?`,
        [cost1, cost2, average, averageManual ? 1 : 0, purchaseCost, purchase?.at ?? null, versionId, productId],
      );
    }

    const uoms = (await this.data.loadUoms([productId], manager)).get(productId) ?? [];
    const costChanged = average != null && (before == null || Math.abs(average - before) > COST_EPSILON);
    const divisorChanged = divisor !== (beforeRule?.cost_divisor ?? 1);
    const sourceChanged = !!rule?.source && rule.source.value !== beforeRule?.source?.value;
    const writes = new Map<string, PriceWrite>();

    // Si cambió el costo (o cuánto trae la presentación) se recalculan las listas editables con margen.
    // Pisa lo capturado a mano; los precios que vengan en la petición mandan.
    if (average != null && (costChanged || divisorChanged)) {
      const lists = await this.data.loadLists(tenantId, { ids: [...editable] }, manager);
      for (const write of this.rules.marginWrites(productId, average, rule, lists, uoms)) {
        writes.set(writeKey(write), write);
      }
    }
    if (sourceChanged && rule?.source) {
      for (const write of await this.sourceWrites(manager, versionId, rule, editable, uoms)) {
        writes.set(writeKey(write), write);
      }
    }
    const linkedSeed = new Map((costChanged || purchase) && average != null ? [[productId, average]] : []);
    if (sourceChanged && rule?.source && rule.source.operation !== 'add') {
      const { operation, value } = rule.source;
      const [origin]: Array<Pick<CostRecord, 'average_cost' | 'purchase_cost'>> = await manager.query(
        `SELECT average_cost, purchase_cost FROM price_list_version_costs WHERE version_id = ? AND product_id = ?`,
        [versionId, rule.source.product_id],
      );
      const [base, purchased] = [toNumber(origin?.average_cost), toNumber(origin?.purchase_cost)].map((amount) =>
        amount == null ? null : fromSource(amount, operation, value),
      );
      await manager.query(
        `UPDATE price_list_version_costs SET average_cost = ?, purchase_cost = ?, average_is_manual = ?
         WHERE version_id = ? AND product_id = ?`,
        [base, purchased, base != null && differs(base, purchased) ? 1 : 0, versionId, productId],
      );
      if (base != null) linkedSeed.set(productId, base);
    }

    const uomIds = new Set(uoms.map((uom) => uom.id));
    const fixed = new Set<string>();
    for (const price of manual) {
      if (!editable.has(price.price_list_id)) {
        throw new BadRequestException('Esa lista no se modifica en este borrador.');
      }
      if (!uomIds.has(price.product_uom_id)) {
        throw new BadRequestException('Esa unidad no pertenece al producto.');
      }
      const write: PriceWrite = { ...price, product_id: productId, price: roundUnitAmount(price.price) };
      writes.set(writeKey(write), write);
      fixed.add(writeKey(write));
    }

    // Solo a mano (precio o margen propio) un producto entra a una lista donde no tenía precio.
    const asked = new Set([
      ...manual.map((price) => pairKey(productId, price.price_list_id)),
      ...(dto.margins ?? [])
        .filter((margin) => margin.margin_percent != null)
        .map((margin) => pairKey(productId, margin.price_list_id)),
    ]);
    const own = this.rules.withMirrors([...writes.values()], rule, editable, fixed);
    const linked = await this.rules.cascade(
      manager,
      tenantId,
      versionId,
      editable,
      own,
      linkedSeed,
    );
    await this.upsertItems(
      manager,
      versionId,
      await this.onlyPriced(manager, versionId, [...own, ...linked.writes], asked),
    );
    await this.saveLinkedCosts(manager, versionId, linked.costs, purchase?.at ?? null);
  }

  /** Recalcula con margen todo el borrador (todas las páginas) en las listas indicadas. */
  async applyMargins(
    tenantId: string,
    versionId: string,
    dto: ApplyMarginsDto,
  ): Promise<{ detail: VersionDetail; updated: number }> {
    const record = await this.findVersion(tenantId, versionId);
    this.assertDraft(record);
    const editable = this.editableIds(record);
    const target = dto.list_ids?.length
      ? editable.filter((listId) => dto.list_ids!.includes(listId))
      : editable;
    const rules = await this.rules.load(tenantId);
    const withProductMargin = new Set(
      [...rules.values()].flatMap((rule) => [...Object.keys(rule.margins), ...Object.keys(rule.mirrors)]),
    );
    const lists = (await this.data.loadLists(tenantId, { ids: target })).filter(
      (list) => list.margin_percent != null || withProductMargin.has(list.id),
    );
    if (!lists.length) {
      throw new BadRequestException(
        'Ninguna de las listas que modificas tiene margen. Asígnalo en Gestionar listas de precios.',
      );
    }

    let updated = 0;
    await this.dataSource.transaction(async (manager) => {
      await this.lockDraft(manager, versionId);
      // Productos sin regla propia: margen de la lista.
      for (const list of lists.filter((item) => item.margin_percent != null)) {
        const result = await manager.query(
          `INSERT INTO price_list_version_items (
             id, version_id, product_id, price_list_id, product_uom_id, price, previous_price, updated_at
           )
           SELECT UUID(), c.version_id, c.product_id, ?, pu.id,
                  ROUND(c.average_cost * (IF(pu.factor > 0, pu.factor, 1) / bf.base_factor) * (1 + ? / 100), 4),
                  NULL, NOW()
           FROM price_list_version_costs c
           INNER JOIN product_uoms pu ON pu.product_id = c.product_id
           INNER JOIN (
             SELECT product_id,
                    COALESCE(
                      MIN(CASE WHEN is_base = 1 AND factor > 0 THEN factor END),
                      MIN(CASE WHEN factor > 0 THEN factor END),
                      1
                    ) AS base_factor
             FROM product_uoms
             GROUP BY product_id
           ) bf ON bf.product_id = c.product_id
           WHERE c.version_id = ? AND c.average_cost IS NOT NULL
             AND NOT EXISTS (
               SELECT 1 FROM price_update_product_rules r
               WHERE r.tenant_id = ? AND r.product_id = c.product_id
             )
             AND EXISTS (
               SELECT 1 FROM price_list_version_items x
               WHERE x.version_id = c.version_id AND x.product_id = c.product_id
                 AND x.price_list_id = ? AND x.price > 0
             )
           ON DUPLICATE KEY UPDATE price = VALUES(price), updated_at = NOW()`,
          [list.id, list.margin_percent, versionId, tenantId, list.id],
        );
        updated += Number(result?.affectedRows ?? 0);
      }

      // Productos con regla: su margen, su presentación y luego los que dependen de ellos.
      const ruleIds = [...rules.keys()];
      if (!ruleIds.length) return;
      const costs: Array<{ product_id: string; average_cost: string }> = await manager.query(
        `SELECT product_id, average_cost FROM price_list_version_costs
         WHERE version_id = ? AND average_cost IS NOT NULL AND product_id IN (?)`,
        [versionId, ruleIds],
      );
      const uoms = await this.data.loadUoms(ruleIds, manager);
      const allowed = new Set(lists.map((list) => list.id));
      const own = costs.flatMap((row) => {
        const rule = rules.get(row.product_id) ?? null;
        const writes = this.rules.marginWrites(
          row.product_id,
          Number(row.average_cost),
          rule,
          lists,
          uoms.get(row.product_id) ?? [],
        );
        return this.rules.withMirrors(writes, rule, allowed);
      });
      const linked = await this.rules.cascade(manager, tenantId, versionId, allowed, own, new Map());
      const writes = await this.onlyPriced(manager, versionId, [...own, ...linked.writes]);
      await this.upsertItems(manager, versionId, writes);
      updated += writes.length;
    });

    return { detail: await this.detail(tenantId, versionId), updated };
  }

  // ---------------------------------------------------------------------------
  // Publicar
  // ---------------------------------------------------------------------------

  /** Publica ya o, si la fecha y hora son futuras, lo deja programado. En uno programado cambia su fecha. */
  async publish(
    tenantId: string,
    versionId: string,
    userId: string | null,
    dto: PublishPriceListVersionDto,
  ): Promise<VersionDetail> {
    await this.findVersion(tenantId, versionId);
    const terms: PublishTerms = {
      validFrom: dateOnly(dto.valid_from),
      time: dto.valid_from_time || null,
      validTo: dto.valid_to ? dateOnly(dto.valid_to) : null,
      userId,
    };
    assertRange(terms.validFrom, terms.validTo);
    const startsAt = effectiveInstant(terms.validFrom, terms.time);

    await this.dataSource.transaction(async (manager) => {
      const [locked] = await this.lockVersion(manager, versionId);
      if (locked?.status !== 'draft') throw new BadRequestException('Esta versión ya no es un borrador.');
      if (startsAt.getTime() <= Date.now()) {
        await this.applyVersion(manager, tenantId, versionId, terms);
        return;
      }
      await manager.query(
        `UPDATE price_list_versions
         SET valid_from = ?, valid_from_time = ?, valid_to = ?, scheduled_at = ?, scheduled_by = ?, updated_at = NOW()
         WHERE id = ?`,
        [terms.validFrom, terms.time, terms.validTo, sqlUtc(startsAt), userId, versionId],
      );
    });

    return this.detail(tenantId, versionId);
  }

  /** Quita la programación: vuelve a ser un borrador que se puede cambiar y conserva la fecha que tenía. */
  async unschedule(tenantId: string, versionId: string): Promise<VersionDetail> {
    await this.findVersion(tenantId, versionId);
    await this.dataSource.transaction(async (manager) => {
      const [locked] = await this.lockVersion(manager, versionId);
      if (locked?.status !== 'draft') throw new BadRequestException('Ya se publicó: sus precios están en uso.');
      await manager.query(
        `UPDATE price_list_versions SET scheduled_at = NULL, scheduled_by = NULL, updated_at = NOW() WHERE id = ?`,
        [versionId],
      );
    });
    return this.detail(tenantId, versionId);
  }

  /** Programados de todas las organizaciones a los que ya les llegó su hora. */
  dueVersions(): Promise<DueVersion[]> {
    return this.dataSource.query(
      `SELECT id, tenant_id FROM price_list_versions
       WHERE status = 'draft' AND scheduled_at <= UTC_TIMESTAMP() ORDER BY scheduled_at, number`,
    );
  }

  /** Publica uno programado. Regresa false si otro proceso ya lo publicó o le quitaron la programación. */
  async publishScheduled({ id, tenant_id }: DueVersion): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const [locked] = await this.lockVersion(manager, id);
      if (locked?.status !== 'draft' || !Number(locked.is_due)) return false;
      await this.applyVersion(manager, tenant_id, id, {
        validFrom: dateOnly(locked.valid_from!),
        time: locked.valid_from_time,
        validTo: locked.valid_to ? dateOnly(locked.valid_to) : null,
        userId: locked.scheduled_by,
      });
      return true;
    });
  }

  private lockVersion(
    manager: EntityManager,
    versionId: string,
  ): Promise<
    Array<Pick<VersionRecord, 'status' | 'valid_from' | 'valid_from_time' | 'valid_to' | 'scheduled_at'> & { scheduled_by: string | null; is_due: string | number | null }>
  > {
    return manager.query(
      `SELECT status, valid_from, valid_from_time, valid_to, scheduled_at, scheduled_by, scheduled_at <= UTC_TIMESTAMP() AS is_due
       FROM price_list_versions WHERE id = ? FOR UPDATE`,
      [versionId],
    );
  }

  /** Pasa los precios del borrador a los que usan ventas y cotizaciones. El llamador ya lo bloqueó. */
  private async applyVersion(manager: EntityManager, tenantId: string, versionId: string, terms: PublishTerms): Promise<void> {
    const iepsFlag = (await loadTenantIepsEnabled(this.dataSource, tenantId)) ? 1 : 0;

    // Los precios que no se tocaron toman el valor en uso (por si se editó un producto aparte).
    await manager.query(
      `UPDATE price_list_version_items i
       INNER JOIN product_prices pp
         ON pp.product_id = i.product_id
        AND pp.price_list_id = i.price_list_id
        AND pp.product_uom_id = i.product_uom_id
       SET i.price = pp.price, i.previous_price = pp.price
       WHERE i.version_id = ?
         AND i.previous_price IS NOT NULL
         AND ABS(i.price - i.previous_price) <= ${COST_EPSILON}`,
      [versionId],
    );

    // Solo los precios cambiados se escriben en product_prices. El impuesto es del producto: un precio
    // en una lista donde no tenía toma el que ya usa en las demás (el más repetido que no sea cero).
    await manager.query(
      `INSERT INTO product_prices (
         id, product_id, price_list_id, product_uom_id, price,
         iva_percentage, ieps_percentage, iva_unit_total, ieps_unit_total,
         subtotal, total, created_at, updated_at
       )
       SELECT UUID(), i.product_id, i.price_list_id, i.product_uom_id, i.price,
              COALESCE(tax.iva, 0), COALESCE(tax.ieps, 0),
              ROUND(i.price * COALESCE(tax.iva, 0) / 100, 2),
              ROUND(i.price * COALESCE(tax.ieps, 0) / 100, 2),
              ROUND(i.price, 2),
              ROUND(i.price * (1 + (COALESCE(tax.iva, 0) + COALESCE(tax.ieps, 0)) / 100), 2),
              NOW(), NOW()
       FROM price_list_version_items i
       LEFT JOIN (
         SELECT pp.product_id, pp.iva_percentage AS iva, IF(? = 0, 0, pp.ieps_percentage) AS ieps,
                ROW_NUMBER() OVER (
                  PARTITION BY pp.product_id
                  ORDER BY COUNT(*) DESC, pp.iva_percentage DESC, pp.ieps_percentage DESC
                ) AS position
         FROM product_prices pp
         INNER JOIN products p ON p.id = pp.product_id AND p.tenant_id = ?
         WHERE pp.iva_percentage > 0 OR pp.ieps_percentage > 0
         GROUP BY pp.product_id, pp.iva_percentage, pp.ieps_percentage
       ) tax ON tax.product_id = i.product_id AND tax.position = 1
       WHERE i.version_id = ?
         AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON})
       ON DUPLICATE KEY UPDATE
         price = VALUES(price),
         ieps_percentage = IF(? = 0, 0, ieps_percentage),
         iva_unit_total = ROUND(VALUES(price) * iva_percentage / 100, 2),
         ieps_unit_total = ROUND(VALUES(price) * IF(? = 0, 0, ieps_percentage) / 100, 2),
         subtotal = ROUND(VALUES(price), 2),
         total = ROUND(
           VALUES(price)
           + (VALUES(price) * iva_percentage / 100)
           + (VALUES(price) * IF(? = 0, 0, ieps_percentage) / 100)
         , 2),
         updated_at = NOW()`,
      [iepsFlag, tenantId, versionId, iepsFlag, iepsFlag, iepsFlag],
    );

    await manager.query(
      `UPDATE price_list_versions
       SET status = 'published', valid_from = ?, valid_from_time = ?, valid_to = ?, scheduled_at = NULL,
           published_at = NOW(), published_by = ?, updated_at = NOW()
       WHERE id = ?`,
      [terms.validFrom, terms.time, terms.validTo, terms.userId, versionId],
    );
    await this.supersedeCovered(manager, tenantId, versionId);
  }

  // ---------------------------------------------------------------------------
  // Apoyo
  // ---------------------------------------------------------------------------

  async findVersion(tenantId: string, versionId: string): Promise<VersionRecord> {
    const rows: VersionRecord[] = await this.dataSource.query(
      `SELECT id, tenant_id, number, name, status, valid_from, valid_from_time, valid_to, scheduled_at, notes,
              price_list_ids, editable_list_ids, base_version_id
       FROM price_list_versions
       WHERE id = ? AND tenant_id = ?
       LIMIT 1`,
      [versionId, tenantId],
    );
    const record = rows[0];
    if (!record) throw new NotFoundException('Versión no encontrada');
    return record;
  }

  /** Un solo alta o cambio de listas de borradores a la vez: así dos no toman la misma. */
  private async lockLists(manager: EntityManager, tenantId: string): Promise<void> {
    await manager.query(`SELECT id FROM product_price_lists WHERE tenant_id = ? ORDER BY id FOR UPDATE`, [tenantId]);
  }

  /** Borrador en el que está cada lista. */
  async draftsByList(
    tenantId: string,
    db: DataSource | EntityManager = this.dataSource,
    lock = false,
  ): Promise<Map<string, DraftRef>> {
    const rows: Array<VersionRef & { price_list_ids: unknown; scheduled_at: string | null }> = await db.query(
      `SELECT id, name, price_list_ids, scheduled_at FROM price_list_versions
       WHERE tenant_id = ? AND status = 'draft' ORDER BY number DESC${lock ? ' FOR UPDATE' : ''}`,
      [tenantId],
    );
    return new Map(
      rows.flatMap(({ id, name, price_list_ids, scheduled_at }) => {
        const draft: DraftRef = { id, name, scheduled_for: scheduledStamp(scheduled_at) };
        return jsonIds(price_list_ids).map((list): [string, DraftRef] => [list, draft]);
      }),
    );
  }

  private async assertListsFree(
    manager: EntityManager,
    tenantId: string,
    lists: PriceListView[],
    exceptVersionId: string | null = null,
  ): Promise<void> {
    const taken = await this.draftsByList(tenantId, manager, true);
    const busy = lists.flatMap((list) => {
      const draft = taken.get(list.id);
      return draft && draft.id !== exceptVersionId ? [`«${list.name}» ya está en el borrador «${draft.name}»`] : [];
    });
    if (busy.length) {
      throw new BadRequestException(`${busy.join('; ')}. Quítala de ahí, o publica ese borrador, para usarla aquí.`);
    }
  }

  private async versionListIds(manager: EntityManager, versionId: string): Promise<string[]> {
    const rows: Array<{ price_list_ids: unknown }> = await manager.query(
      `SELECT price_list_ids FROM price_list_versions WHERE id = ? FOR UPDATE`,
      [versionId],
    );
    return jsonIds(rows[0]?.price_list_ids);
  }

  /** En un borrador todas sus listas se modifican. */
  private async saveVersionLists(manager: EntityManager, versionId: string, listIds: string[]): Promise<void> {
    const ids = JSON.stringify(listIds);
    await manager.query(
      `UPDATE price_list_versions SET price_list_ids = ?, editable_list_ids = ?, updated_at = NOW() WHERE id = ?`,
      [ids, ids, versionId],
    );
  }

  /** Última versión publicada que incluye cada lista, de la más nueva a la más vieja. */
  private async publishedVersionByList(
    db: DataSource | EntityManager,
    tenantId: string,
    listIds: string[],
  ): Promise<Map<string, string>> {
    const rows: Array<{ id: string; price_list_ids: unknown }> = await db.query(
      `SELECT id, price_list_ids FROM price_list_versions
       WHERE tenant_id = ? AND status <> 'draft' ORDER BY published_at DESC, number DESC`,
      [tenantId],
    );
    const result = new Map<string, string>();
    for (const row of rows) {
      for (const listId of jsonIds(row.price_list_ids)) {
        if (listIds.includes(listId) && !result.has(listId)) result.set(listId, row.id);
      }
    }
    return result;
  }

  /** Versión de la que salen los precios en uso de cada lista. */
  async currentByList(tenantId: string): Promise<Map<string, CurrentVersion>> {
    const rows: Array<Omit<CurrentVersion, 'number'> & { number: string; price_list_ids: unknown }> = await this.dataSource.query(
      `SELECT id, number, name, status, valid_from, valid_to, published_at, price_list_ids FROM price_list_versions
       WHERE tenant_id = ? AND status = 'published' ORDER BY published_at DESC, number DESC`,
      [tenantId],
    );
    const result = new Map<string, CurrentVersion>();
    for (const { price_list_ids, ...row } of rows) {
      const version: CurrentVersion = {
        ...row,
        number: Number(row.number),
        valid_from: row.valid_from ? dateOnly(row.valid_from) : null,
        valid_to: row.valid_to ? dateOnly(row.valid_to) : null,
      };
      for (const listId of jsonIds(price_list_ids)) if (!result.has(listId)) result.set(listId, version);
    }
    return result;
  }

  private async publishedCosts(manager: EntityManager, tenantId: string, listIds: string[]): Promise<PublishedCosts> {
    const versions = await this.publishedVersionByList(manager, tenantId, listIds);
    if (!versions.size) return new Map();
    const rows: Array<{ version_id: string; product_id: string; average_cost: string }> = await manager.query(
      `SELECT version_id, product_id, average_cost FROM price_list_version_costs
       WHERE version_id IN (?) AND average_cost IS NOT NULL`,
      [[...new Set(versions.values())]],
    );
    const byVersion = new Map<string, Map<string, number>>();
    for (const row of rows) {
      const costs = byVersion.get(row.version_id) ?? new Map<string, number>();
      costs.set(row.product_id, Number(row.average_cost));
      byVersion.set(row.version_id, costs);
    }
    return new Map([...versions].map(([listId, id]) => [listId, byVersion.get(id) ?? new Map()]));
  }

  /** Marca como reemplazadas las publicadas cuyas listas activas ya están todas en versiones más nuevas. */
  private async supersedeCovered(manager: EntityManager, tenantId: string, newestId: string): Promise<void> {
    const active = new Set((await this.data.loadLists(tenantId, { activeOnly: true }, manager)).map((list) => list.id));
    const rows: Array<{ id: string; price_list_ids: unknown }> = await manager.query(
      `SELECT id, price_list_ids FROM price_list_versions
       WHERE tenant_id = ? AND status = 'published' ORDER BY (id = ?) DESC, published_at DESC, number DESC`,
      [tenantId, newestId],
    );
    const covered = new Set<string>();
    const replaced: string[] = [];
    for (const row of rows) {
      const lists = jsonIds(row.price_list_ids);
      if (row.id !== newestId && lists.every((id) => covered.has(id) || !active.has(id))) replaced.push(row.id);
      for (const id of lists) covered.add(id);
    }
    if (!replaced.length) return;
    await manager.query(
      `UPDATE price_list_versions SET status = 'superseded', superseded_at = NOW(), updated_at = NOW() WHERE id IN (?)`,
      [replaced],
    );
  }

  editableIds(record: VersionRecord): string[] {
    if (record.status !== 'draft') return [];
    return jsonIds(record.editable_list_ids);
  }

  /** Bloquea el borrador: si se publicó mientras tanto, su copia de costos y precios ya no se toca. */
  private async lockDraft(manager: EntityManager, versionId: string): Promise<void> {
    const [locked] = await this.lockVersion(manager, versionId);
    if (locked?.status !== 'draft') throw new BadRequestException('Esta versión ya no es un borrador.');
    assertNotScheduled(locked);
  }

  /** Se puede modificar: es borrador y no está programado. */
  private assertDraft(record: VersionRecord): void {
    if (record.status !== 'draft') {
      throw new BadRequestException('Solo se puede modificar una versión en borrador.');
    }
    assertNotScheduled(record);
  }

  private async summaryQuery(whereSql: string, params: unknown[]): Promise<VersionSummary[]> {
    const rows = (await this.dataSource.query(
      `SELECT v.id, v.number, v.name, v.status, v.valid_from, v.valid_from_time, v.valid_to, v.notes,
              v.scheduled_at, v.scheduled_at < UTC_TIMESTAMP() - INTERVAL 3 MINUTE AS schedule_late,
              TRIM(CONCAT(IFNULL(su.first_name, ''), ' ', IFNULL(su.last_name, ''))) AS scheduled_by_name,
              v.price_list_ids, v.editable_list_ids, v.created_at, v.published_at, v.superseded_at,
              b.id AS base_id, b.name AS base_name, b.number AS base_number,
              TRIM(CONCAT(IFNULL(cu.first_name, ''), ' ', IFNULL(cu.last_name, ''))) AS created_by_name,
              TRIM(CONCAT(IFNULL(pu.first_name, ''), ' ', IFNULL(pu.last_name, ''))) AS published_by_name,
              (SELECT COUNT(*) FROM price_list_version_costs c
                WHERE c.version_id = v.id AND c.is_reference = 0) AS product_count,
              (SELECT COUNT(*) FROM price_list_version_items i
                WHERE i.version_id = v.id
                  AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON})) AS changed_prices,
              (SELECT COUNT(DISTINCT i.product_id) FROM price_list_version_items i
                WHERE i.version_id = v.id
                  AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON})) AS changed_products,
              (SELECT COUNT(*) FROM price_list_version_costs c
                WHERE c.version_id = v.id AND c.is_reference = 0 AND c.previous_average_cost IS NOT NULL
                  AND c.average_cost IS NOT NULL
                  AND ABS(c.average_cost - c.previous_average_cost) > ${COST_EPSILON}) AS cost_changed,
              (SELECT COUNT(*) FROM price_list_version_sends s
                WHERE s.version_id = v.id AND s.channel = 'email' AND s.status = 'sent') AS send_count,
              (SELECT COUNT(DISTINCT COALESCE(s.customer_id, s.to_email)) FROM price_list_version_sends s
                WHERE s.version_id = v.id AND s.channel = 'email' AND s.status = 'sent') AS customers_sent
       FROM price_list_versions v
       LEFT JOIN price_list_versions b ON b.id = v.base_version_id
       LEFT JOIN users cu ON cu.id = v.created_by
       LEFT JOIN users pu ON pu.id = v.published_by
       LEFT JOIN users su ON su.id = v.scheduled_by
       WHERE ${whereSql}
       ORDER BY v.number DESC`,
      params,
    )) as Array<Record<string, unknown>>;

    const today = todayText();
    return rows.map((row) => {
      const status = row.status as VersionStatus;
      const validTo = row.valid_to ? dateOnly(String(row.valid_to)) : null;
      let display: VersionDisplayStatus = status === 'published' ? 'active' : status;
      if (status === 'published' && validTo && validTo < today) display = 'expired';
      const scheduledFor = status === 'draft' ? scheduledStamp(row.scheduled_at as string | null) : null;
      if (scheduledFor) display = 'scheduled';
      return {
        id: String(row.id),
        number: Number(row.number),
        name: String(row.name),
        status,
        display_status: display,
        valid_from: row.valid_from ? dateOnly(String(row.valid_from)) : null,
        valid_from_time: (row.valid_from_time as string | null) ?? null,
        valid_to: validTo,
        scheduled_for: scheduledFor,
        schedule_late: !!scheduledFor && Number(row.schedule_late) === 1,
        scheduled_by_name: (scheduledFor && (row.scheduled_by_name as string)) || null,
        notes: (row.notes as string | null) ?? null,
        price_list_ids: jsonIds(row.price_list_ids),
        editable_list_ids: status === 'draft' ? jsonIds(row.editable_list_ids) : [],
        product_count: Number(row.product_count ?? 0),
        changed_prices: Number(row.changed_prices ?? 0),
        changed_products: Number(row.changed_products ?? 0),
        cost_changed: Number(row.cost_changed ?? 0),
        send_count: Number(row.send_count ?? 0),
        customers_sent: Number(row.customers_sent ?? 0),
        base_version: row.base_id
          ? { id: String(row.base_id), name: String(row.base_name), number: Number(row.base_number) }
          : null,
        created_at: asDateText(row.created_at as string),
        created_by_name: (row.created_by_name as string) || null,
        published_at: row.published_at ? asDateText(row.published_at as string) : null,
        published_by_name: (row.published_by_name as string) || null,
        superseded_at: row.superseded_at ? asDateText(row.superseded_at as string) : null,
      };
    });
  }

  private sheetWhere(
    versionId: string,
    query: QueryVersionSheetDto,
    isDraft: boolean,
  ): { whereSql: string; params: unknown[] } {
    const where = ['c.version_id = ?'];
    // Los de referencia (la caja de un kilo) solo salen si Compras cambió su costo: ahí se trae.
    if (query.filter !== 'cost_pending') where.push('c.is_reference = 0');
    const params: unknown[] = [versionId];
    const search = query.search?.trim();
    if (search) {
      const term = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
      where.push(
        `(p.name LIKE ? ESCAPE '\\\\' OR p.sku LIKE ? ESCAPE '\\\\' OR IFNULL(p.external_sku, '') LIKE ? ESCAPE '\\\\')`,
      );
      params.push(term, term, term);
    }
    switch (query.filter) {
      case 'cost_changed':
        where.push(
          `c.previous_average_cost IS NOT NULL AND c.average_cost IS NOT NULL
           AND ABS(c.average_cost - c.previous_average_cost) > ${COST_EPSILON}`,
        );
        break;
      case 'cost_up':
        where.push(`${COST_TREND_SQL} > ${COST_EPSILON}`);
        break;
      case 'cost_down':
        where.push(`${COST_TREND_SQL} < -${COST_EPSILON}`);
        break;
      case 'price_changed':
        where.push(
          `EXISTS (SELECT 1 FROM price_list_version_items i
                   WHERE i.version_id = c.version_id AND i.product_id = c.product_id
                     AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON}))`,
        );
        break;
      case 'no_purchase':
        where.push('c.purchase_cost IS NULL AND c.cost_1 IS NULL AND c.cost_2 IS NULL');
        break;
      case 'cost_pending':
        where.push(isDraft ? COST_PENDING_SQL : '1 = 0');
        break;
      case 'no_price':
        where.push(
          `NOT EXISTS (SELECT 1 FROM price_list_version_items i
                       WHERE i.version_id = c.version_id AND i.product_id = c.product_id AND i.price > 0)`,
        );
        break;
      default:
        break;
    }
    return { whereSql: where.join(' AND '), params };
  }

  private async sheetStats(versionId: string, isDraft: boolean): Promise<VersionDetail['stats']> {
    const rows: Array<Record<string, string | number>> = await this.dataSource.query(
      `SELECT
         SUM(c.is_reference = 0) AS products,
         SUM(c.is_reference = 0 AND c.previous_average_cost IS NOT NULL AND c.average_cost IS NOT NULL
             AND ABS(c.average_cost - c.previous_average_cost) > ${COST_EPSILON}) AS cost_changed,
         SUM(c.is_reference = 0 AND ${COST_TREND_SQL} > ${COST_EPSILON}) AS cost_up,
         SUM(c.is_reference = 0 AND ${COST_TREND_SQL} < -${COST_EPSILON}) AS cost_down,
         SUM(c.is_reference = 0 AND c.purchase_cost IS NULL AND c.cost_1 IS NULL AND c.cost_2 IS NULL) AS no_purchase,
         SUM(EXISTS (
               SELECT 1 FROM price_list_version_items i
               WHERE i.version_id = c.version_id AND i.product_id = c.product_id
                 AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON})
             )) AS price_changed,
         SUM(c.is_reference = 0 AND NOT EXISTS (
               SELECT 1 FROM price_list_version_items i
               WHERE i.version_id = c.version_id AND i.product_id = c.product_id AND i.price > 0
             )) AS no_price,
         ${isDraft ? `SUM(${COST_PENDING_SQL})` : '0'} AS cost_pending
       FROM price_list_version_costs c
       WHERE c.version_id = ?`,
      [versionId],
    );
    const row = rows[0] ?? {};
    return {
      products: Number(row.products ?? 0),
      cost_changed: Number(row.cost_changed ?? 0),
      cost_up: Number(row.cost_up ?? 0),
      cost_down: Number(row.cost_down ?? 0),
      price_changed: Number(row.price_changed ?? 0),
      no_purchase: Number(row.no_purchase ?? 0),
      no_price: Number(row.no_price ?? 0),
      cost_pending: Number(row.cost_pending ?? 0),
    };
  }

  private async loadRow(tenantId: string, versionId: string, productId: string): Promise<VersionRowView> {
    const rows = (await this.dataSource.query(
      `SELECT p.id, p.sku, p.external_sku, p.name, p.is_active,
              c.product_id, c.cost_1, c.cost_2, c.average_cost, c.average_is_manual,
              c.previous_average_cost, c.note, c.purchase_cost, c.purchase_cost_at, c.purchase_1_folio, c.purchase_1_at,
              c.purchase_2_folio, c.purchase_2_at
       FROM price_list_version_costs c
       INNER JOIN products p ON p.id = c.product_id
       WHERE c.version_id = ? AND c.product_id = ?`,
      [versionId, productId],
    )) as Parameters<PriceListVersionsService['hydrateRows']>[2];
    // Solo se relee un producto al guardarlo, y eso únicamente pasa en borrador.
    const [row] = await this.hydrateRows(tenantId, versionId, rows, true);
    if (!row) throw new NotFoundException('El producto no está en esta versión.');
    return row;
  }

  private async hydrateRows(
    tenantId: string,
    versionId: string,
    rows: Array<
      CostRecord & {
        id: string;
        sku: string;
        external_sku: string | null;
        name: string;
        is_active: number | boolean;
      }
    >,
    isDraft: boolean,
  ): Promise<VersionRowView[]> {
    if (!rows.length) return [];
    const ids = rows.map((row) => row.id);
    const uoms = await this.data.loadUoms(ids);
    const items = (await this.dataSource.query(
      `SELECT product_id, price_list_id, product_uom_id, price, previous_price
       FROM price_list_version_items
       WHERE version_id = ? AND product_id IN (?)`,
      [versionId, ids],
    )) as Array<{
      product_id: string;
      price_list_id: string;
      product_uom_id: string;
      price: string;
      previous_price: string | null;
    }>;
    const current = (await this.dataSource.query(
      `SELECT product_id, price_list_id, product_uom_id, price
       FROM product_prices
       WHERE product_id IN (?)`,
      [ids],
    )) as Array<{ product_id: string; price_list_id: string; product_uom_id: string; price: string }>;
    const currentByProduct = new Map<string, CurrentPriceView[]>();
    for (const item of current) {
      const list = currentByProduct.get(item.product_id) ?? [];
      list.push({
        price_list_id: item.price_list_id,
        product_uom_id: item.product_uom_id,
        price: Number(item.price),
      });
      currentByProduct.set(item.product_id, list);
    }
    const byProduct = new Map<string, VersionPriceView[]>();
    for (const item of items) {
      const list = byProduct.get(item.product_id) ?? [];
      list.push({
        price_list_id: item.price_list_id,
        product_uom_id: item.product_uom_id,
        price: Number(item.price),
        previous_price: item.previous_price == null ? null : Number(item.previous_price),
      });
      byProduct.set(item.product_id, list);
    }

    const rules = await this.rules.load(tenantId, { productIds: ids });
    const dependentRules = [...(await this.rules.load(tenantId, { sourceIds: ids })).values()];
    const dependentNames: Array<{ id: string; name: string; code: string }> = dependentRules.length
      ? await this.dataSource.query(
          `SELECT id, name, COALESCE(NULLIF(TRIM(external_sku), ''), sku) AS code FROM products WHERE id IN (?)`,
          [dependentRules.map((rule) => rule.product_id)],
        )
      : [];
    const nameById = new Map(dependentNames.map((item) => [item.id, item]));
    const sourceCosts = await this.sourceCosts(tenantId, versionId, [...rules.values()]);
    const pendingCosts = isDraft ? await this.pendingCosts(tenantId, versionId, ids) : new Map();
    const entries = await this.purchaseEntries(tenantId, versionId, ids);

    return rows.map((row) => {
      const rule = rules.get(row.id);
      const selected = (uoms.get(row.id) ?? []).slice(0, UOMS_PER_PRODUCT);
      const selectedIds = new Set(selected.map((uom) => uom.id));
      const average = toNumber(row.average_cost);
      const previous = toNumber(row.previous_average_cost);
      return {
        id: row.id,
        sku: row.sku,
        code: row.external_sku?.trim() || row.sku,
        name: row.name,
        is_active: isTrue(row.is_active),
        uoms: selected,
        cost_1: toNumber(row.cost_1),
        cost_2: toNumber(row.cost_2),
        average_cost: average,
        average_is_manual: isTrue(row.average_is_manual),
        previous_average_cost: previous,
        note: row.note,
        purchase_cost:
          row.purchase_cost == null ? null : { cost: Number(row.purchase_cost), updated_at: row.purchase_cost_at },
        purchase_entry: entries.get(row.id) ?? null,
        pending_cost: pendingCosts.get(row.id) ?? null,
        source_cost: rule?.source ? (sourceCosts.get(rule.source.product_id) ?? null) : null,
        rule: rule
          ? {
              cost_unit: rule.cost_unit,
              cost_divisor: rule.cost_divisor,
              rounding: rule.rounding,
              margins: rule.margins,
              mirrors: rule.mirrors,
              source: rule.source,
            }
          : null,
        dependents: dependentRules
          .filter((item) => item.source?.product_id === row.id)
          .map((item) => nameById.get(item.product_id))
          .filter((item): item is { id: string; name: string; code: string } => !!item),
        current_prices: currentByProduct.get(row.id) ?? [],
        cost_change_pct:
          average != null && previous != null && previous > 0
            ? Number((((average - previous) / previous) * 100).toFixed(2))
            : null,
        purchase_1: row.purchase_1_folio
          ? { folio: row.purchase_1_folio, purchased_at: asDateText(row.purchase_1_at) }
          : null,
        purchase_2: row.purchase_2_folio
          ? { folio: row.purchase_2_folio, purchased_at: asDateText(row.purchase_2_at) }
          : null,
        prices: (byProduct.get(row.id) ?? []).filter((price) => selectedIds.has(price.product_uom_id)),
      };
    });
  }

  /** Versiones del costo de compra de un producto (o de su caja) y sus precios en las últimas listas publicadas. */
  async productHistory(
    tenantId: string,
    versionId: string,
    productId: string,
  ): Promise<{ cost_product_id: string; costs: PurchaseCostVersion[]; prices: PublishedPrices[] }> {
    await this.findVersion(tenantId, versionId);
    const rules = await this.rules.load(tenantId);
    const owner = costOwnerOf(productId, (key) => rules.get(key)?.source);
    const [costs, rows] = await Promise.all([
      this.purchaseCosts.history(tenantId, owner),
      this.dataSource.query(
        `SELECT v.id, v.name, v.published_at, i.price_list_id, i.product_uom_id, i.price
         FROM (
           SELECT id, name, number, published_at FROM price_list_versions
           WHERE tenant_id = ? AND status <> 'draft' AND id <> ?
             AND EXISTS (
               SELECT 1 FROM price_list_version_items x
               WHERE x.version_id = price_list_versions.id AND x.product_id = ?
             )
           ORDER BY number DESC LIMIT ${PRICE_HISTORY_SIZE}
         ) v
         INNER JOIN price_list_version_items i ON i.version_id = v.id AND i.product_id = ?
         ORDER BY v.number DESC`,
        [tenantId, versionId, productId, productId],
      ) as Promise<
        Array<{
          id: string;
          name: string;
          published_at: Date | null;
          price_list_id: string;
          product_uom_id: string;
          price: string;
        }>
      >,
    ]);
    const published = new Map<string, PublishedPrices>();
    for (const row of rows) {
      const entry = published.get(row.id) ?? { id: row.id, name: row.name, published_at: row.published_at, prices: [] };
      entry.prices.push({
        price_list_id: row.price_list_id,
        product_uom_id: row.product_uom_id,
        price: Number(row.price),
      });
      published.set(row.id, entry);
    }
    return { cost_product_id: owner, costs, prices: [...published.values()] };
  }

  /**
   * Versión del costo de Compras que usa cada producto: la última con el costo copiado en esta lista. En lo publicado
   * solo cuentan las capturadas antes de publicar.
   */
  private async purchaseEntries(
    tenantId: string,
    versionId: string,
    productIds: string[],
  ): Promise<Map<string, PurchaseEntry>> {
    const rules = await this.rules.load(tenantId);
    const owners = new Map(productIds.map((id) => [id, costOwnerOf(id, (key) => rules.get(key)?.source)]));
    const ownerIds = [...new Set(owners.values())];
    const rows: Array<{
      product_id: string;
      version: string;
      versions: string;
      cost: string;
      note: string | null;
      created_at: Date;
      created_by_name: string | null;
    }> = await this.dataSource.query(
      `SELECT l.product_id, l.version, l.versions, l.cost, l.note, l.created_at,
              NULLIF(TRIM(CONCAT(IFNULL(u.first_name, ''), ' ', IFNULL(u.last_name, ''))), '') AS created_by_name
       FROM (
         SELECT product_id, cost, note, created_by, created_at,
                ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY created_at, id) AS version,
                COUNT(*) OVER (PARTITION BY product_id) AS versions
         FROM price_update_purchase_cost_logs
         WHERE tenant_id = ? AND product_id IN (?)
       ) l
       INNER JOIN price_list_version_costs c ON c.version_id = ? AND c.product_id = l.product_id
       INNER JOIN price_list_versions v ON v.id = c.version_id
       LEFT JOIN users u ON u.id = l.created_by
       WHERE ABS(l.cost - c.purchase_cost) <= ${COST_EPSILON}
         AND (v.published_at IS NULL OR l.created_at <= v.published_at)
       ORDER BY l.version`,
      [tenantId, ownerIds, versionId],
    );
    // Van en orden: se queda la más reciente de cada producto.
    const byOwner = new Map(rows.map((row) => [row.product_id, row]));
    const entries = new Map<string, PurchaseEntry>();
    for (const [id, owner] of owners) {
      const row = byOwner.get(owner);
      if (!row) continue;
      entries.set(id, {
        product_id: owner,
        version: Number(row.version),
        versions: Number(row.versions),
        cost: Number(row.cost),
        note: row.note,
        updated_at: row.created_at,
        updated_by_name: row.created_by_name,
      });
    }
    return entries;
  }

  /** Costos de Compras más nuevos que los del borrador, por producto (el kilo apunta a su caja). */
  private async pendingCosts(
    tenantId: string,
    versionId: string,
    productIds: string[],
  ): Promise<Map<string, NonNullable<VersionRowView['pending_cost']>>> {
    const [live, rules] = await Promise.all([this.data.loadPurchaseCosts(tenantId), this.rules.load(tenantId)]);
    const owners = new Map(productIds.map((id) => [id, costOwnerOf(id, (key) => rules.get(key)?.source)]));
    const copied: Array<Pick<CostRecord, 'product_id' | 'purchase_cost'>> = await this.dataSource.query(
      `SELECT product_id, purchase_cost FROM price_list_version_costs WHERE version_id = ? AND product_id IN (?)`,
      [versionId, [...new Set(owners.values())]],
    );
    const copiedById = new Map(copied.map((row) => [row.product_id, toNumber(row.purchase_cost)]));
    const pending = new Map<string, NonNullable<VersionRowView['pending_cost']>>();
    for (const [id, owner] of owners) {
      const current = live.get(owner);
      if (!current || !copiedById.has(owner) || !differs(current.cost, copiedById.get(owner) ?? null)) continue;
      pending.set(id, { product_id: owner, cost: current.cost, updated_at: current.at });
    }
    return pending;
  }

  /** Costo y presentación, en esta versión, de los productos de los que salen otros. */
  private async sourceCosts(
    tenantId: string,
    versionId: string,
    rules: ProductPriceRule[],
  ): Promise<Map<string, { cost: number | null; purchase_cost: number | null; unit: string }>> {
    const ids = [...new Set(rules.flatMap((rule) => (rule.source ? [rule.source.product_id] : [])))];
    if (!ids.length) return new Map();
    const [costs, sourceRules, uoms] = await Promise.all([
      this.dataSource.query(
        `SELECT product_id, average_cost, purchase_cost FROM price_list_version_costs
         WHERE version_id = ? AND product_id IN (?)`,
        [versionId, ids],
      ) as Promise<Array<Pick<CostRecord, 'product_id' | 'average_cost' | 'purchase_cost'>>>,
      this.rules.load(tenantId, { productIds: ids }),
      this.data.loadUoms(ids),
    ]);
    return new Map(
      costs.map((row) => [
        row.product_id,
        {
          cost: toNumber(row.average_cost),
          purchase_cost: toNumber(row.purchase_cost),
          unit: sourceRules.get(row.product_id)?.cost_unit || (uoms.get(row.product_id)?.[0]?.name ?? ''),
        },
      ]),
    );
  }

  /** Mete a la versión los productos activos con precio en esas listas. Devuelve los renglones de costo nuevos. */
  private async seedProducts(
    manager: EntityManager,
    tenantId: string,
    versionId: string,
    listIds: string[],
  ): Promise<string[]> {
    if (!listIds.length) return [];
    const rows: Array<{ product_id: string }> = await manager.query(
      `SELECT DISTINCT pp.product_id
       FROM product_prices pp
       INNER JOIN products p ON p.id = pp.product_id
       WHERE p.tenant_id = ? AND p.is_active = 1 AND pp.price_list_id IN (?) AND pp.price > 0`,
      [tenantId, listIds],
    );
    return this.includeProducts(manager, tenantId, versionId, rows.map((row) => row.product_id));
  }

  /** Deja visibles esos productos en la versión, con los productos de los que sale su costo como referencia. */
  private async includeProducts(
    manager: EntityManager,
    tenantId: string,
    versionId: string,
    productIds: string[],
  ): Promise<string[]> {
    if (!productIds.length) return [];
    await manager.query(
      `UPDATE price_list_version_costs SET is_reference = 0 WHERE version_id = ? AND product_id IN (?)`,
      [versionId, productIds],
    );
    const added = await this.insertCostRows(manager, tenantId, versionId, productIds, false);
    return [...added, ...(await this.syncReferences(manager, tenantId, versionId))];
  }

  /** Referencias: productos fuera de las listas elegidas de los que sale el costo de otro (la caja de un kilo). */
  private async syncReferences(manager: EntityManager, tenantId: string, versionId: string): Promise<string[]> {
    const rows: Array<{ product_id: string; is_reference: number | boolean }> = await manager.query(
      `SELECT product_id, is_reference FROM price_list_version_costs WHERE version_id = ?`,
      [versionId],
    );
    const rules = await this.rules.load(tenantId, {}, manager);
    const visible = new Set(rows.filter((row) => !isTrue(row.is_reference)).map((row) => row.product_id));
    const needed = new Set<string>();
    for (const id of visible) {
      let source = rules.get(id)?.source;
      while (source && !needed.has(source.product_id)) {
        needed.add(source.product_id);
        source = rules.get(source.product_id)?.source;
      }
    }
    const extra = rows.filter((row) => isTrue(row.is_reference) && !needed.has(row.product_id)).map((row) => row.product_id);
    if (extra.length) {
      await manager.query(`DELETE FROM price_list_version_costs WHERE version_id = ? AND product_id IN (?)`, [
        versionId,
        extra,
      ]);
    }
    return this.insertCostRows(manager, tenantId, versionId, [...needed], true);
  }

  /** Renglones de costo que falten; el costo anterior es el de la última versión publicada con esas listas. */
  private async insertCostRows(
    manager: EntityManager,
    tenantId: string,
    versionId: string,
    productIds: string[],
    reference: boolean,
  ): Promise<string[]> {
    if (!productIds.length) return [];
    const present: Array<{ product_id: string }> = await manager.query(
      `SELECT product_id FROM price_list_version_costs WHERE version_id = ?`,
      [versionId],
    );
    const known = new Set(present.map((row) => row.product_id));
    const missing = productIds.filter((id) => !known.has(id));
    if (!missing.length) return [];
    const bases = await this.publishedCosts(manager, tenantId, await this.versionListIds(manager, versionId));
    const previous = (id: string): number | null => {
      for (const costs of bases.values()) if (costs.has(id)) return costs.get(id)!;
      return null;
    };
    for (let index = 0; index < missing.length; index += CHUNK) {
      const chunk = missing.slice(index, index + CHUNK);
      await manager.query(
        `INSERT INTO price_list_version_costs (id, version_id, product_id, previous_average_cost, is_reference, updated_at)
         VALUES ${chunk.map(() => '(?, ?, ?, ?, ?, NOW())').join(', ')}`,
        chunk.flatMap((id) => [randomUUID(), versionId, id, previous(id), reference ? 1 : 0]),
      );
    }
    return missing;
  }

  /** Copia los precios en uso de esas listas que aún no estén, de los productos de la versión. */
  private async seedItems(
    manager: EntityManager,
    versionId: string,
    listIds: string[],
  ): Promise<number> {
    if (!listIds.length) return 0;
    const result = await manager.query(
      `INSERT INTO price_list_version_items (
         id, version_id, product_id, price_list_id, product_uom_id, price, previous_price, updated_at
       )
       SELECT UUID(), ?, pp.product_id, pp.price_list_id, pp.product_uom_id, pp.price, pp.price, NOW()
       FROM product_prices pp
       INNER JOIN price_list_version_costs c
         ON c.version_id = ? AND c.product_id = pp.product_id AND c.is_reference = 0
       WHERE pp.price_list_id IN (?)
         AND NOT EXISTS (
           SELECT 1 FROM price_list_version_items x
           WHERE x.version_id = ? AND x.product_id = pp.product_id
             AND x.price_list_id = pp.price_list_id AND x.product_uom_id = pp.product_uom_id
         )`,
      [versionId, versionId, listIds, versionId],
    );
    return Number(result?.affectedRows ?? 0);
  }

  /**
   * Lee el costo de Compras y las dos últimas órdenes, y fija el costo base donde no se ajustó a mano.
   * Si el de Compras cambió, recalcula los precios de ese producto. En un renglón nuevo se compara lista por lista:
   * cada una pudo publicarse con un costo distinto.
   */
  private async snapshotCosts(
    manager: EntityManager,
    tenantId: string,
    versionId: string,
    productIds: string[] | null,
  ): Promise<void> {
    const purchases = await this.data.loadPurchases(tenantId, productIds, manager);
    const live = await this.data.loadPurchaseCosts(tenantId, manager);
    const current: Array<
      Pick<
        CostRecord,
        'product_id' | 'average_is_manual' | 'average_cost' | 'previous_average_cost'
      >
    > =
      await manager.query(
        `SELECT product_id, average_is_manual, average_cost, previous_average_cost
         FROM price_list_version_costs WHERE version_id = ?${productIds ? ' AND product_id IN (?)' : ''}`,
        productIds ? [versionId, productIds] : [versionId],
      );

    const rules = await this.rules.load(tenantId, {}, manager);
    const listIds = await this.versionListIds(manager, versionId);
    const bases = await this.publishedCosts(manager, tenantId, listIds);
    const recalculated = new Map<string, { cost: number; lists: string[] | typeof ALL_LISTS }>();
    const updates: Array<{
      productId: string;
      first: PurchaseCost | null;
      second: PurchaseCost | null;
      average: number | null;
      purchase: { cost: number; at: Date } | null;
    }> = [];
    for (const row of current) {
      const list = purchases.get(row.product_id) ?? [];
      const first = list[0] ?? null;
      const second = list[1] ?? null;
      const manual = isTrue(row.average_is_manual);
      const purchase = purchaseCostOf(row.product_id, live, (id) => rules.get(id)?.source);
      const before = toNumber(row.average_cost);
      const average = manual
        ? before
        : purchase?.cost ?? automaticBaseCost(
            toNumber(row.previous_average_cost),
            perPresentation(first?.base_cost ?? null, rules.get(row.product_id)?.cost_divisor ?? 1),
            perPresentation(second?.base_cost ?? null, rules.get(row.product_id)?.cost_divisor ?? 1),
          );
      if (purchase && !manual && !rules.get(row.product_id)?.source && differs(average, before)) {
        const lists = before != null ? ALL_LISTS : outdatedLists(row.product_id, purchase.cost, listIds, bases);
        if (lists.length) recalculated.set(row.product_id, { cost: purchase.cost, lists });
      }
      updates.push({ productId: row.product_id, first, second, average, purchase });
    }

    for (let index = 0; index < updates.length; index += CHUNK) {
      const chunk = updates.slice(index, index + CHUNK);
      const placeholders: string[] = [];
      const params: unknown[] = [];
      for (const { productId, first, second, average, purchase } of chunk) {
        placeholders.push('(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())');
        params.push(
          randomUUID(),
          versionId,
          productId,
          first?.base_cost ?? null,
          second?.base_cost ?? null,
          average,
          first?.folio ?? null,
          first ? sqlDateTime(first.purchased_at) : null,
          second?.folio ?? null,
          second ? sqlDateTime(second.purchased_at) : null,
          purchase?.cost ?? null,
          purchase?.at ?? null,
        );
      }
      await manager.query(
        `INSERT INTO price_list_version_costs (
           id, version_id, product_id, cost_1, cost_2, average_cost,
           purchase_1_folio, purchase_1_at, purchase_2_folio, purchase_2_at,
           purchase_cost, purchase_cost_at, updated_at
         ) VALUES ${placeholders.join(', ')}
         ON DUPLICATE KEY UPDATE
           cost_1 = VALUES(cost_1),
           cost_2 = VALUES(cost_2),
           average_cost = VALUES(average_cost),
           purchase_1_folio = VALUES(purchase_1_folio),
           purchase_1_at = VALUES(purchase_1_at),
           purchase_2_folio = VALUES(purchase_2_folio),
           purchase_2_at = VALUES(purchase_2_at),
           purchase_cost = VALUES(purchase_cost),
           purchase_cost_at = VALUES(purchase_cost_at),
           updated_at = NOW()`,
        params,
      );
    }
    await this.recalculate(manager, tenantId, versionId, recalculated, rules);
  }

  /** Al agregar una lista, recalcula ahí los productos que ya estaban si se publicó con otro costo. */
  private async priceAddedList(
    manager: EntityManager,
    tenantId: string,
    versionId: string,
    listId: string,
    skip: ReadonlySet<string>,
  ): Promise<void> {
    const rows: Array<Pick<CostRecord, 'product_id' | 'average_cost'>> = await manager.query(
      `SELECT DISTINCT c.product_id, c.average_cost
       FROM price_list_version_costs c
       INNER JOIN price_list_version_items i
         ON i.version_id = c.version_id AND i.product_id = c.product_id AND i.price_list_id = ?
       WHERE c.version_id = ? AND c.purchase_cost IS NOT NULL AND c.average_cost IS NOT NULL`,
      [listId, versionId],
    );
    const rules = await this.rules.load(tenantId, {}, manager);
    const bases = await this.publishedCosts(manager, tenantId, [listId]);
    const costs = new Map<string, { cost: number; lists: string[] }>();
    for (const row of rows) {
      const cost = Number(row.average_cost);
      if (skip.has(row.product_id) || rules.get(row.product_id)?.source) continue;
      const lists = outdatedLists(row.product_id, cost, [listId], bases);
      if (lists.length) costs.set(row.product_id, { cost, lists });
    }
    await this.recalculate(manager, tenantId, versionId, costs, rules);
  }

  /** Precios por margen de los productos indicados (y los que dependen de ellos) en las listas de cada uno. */
  private async recalculate(
    manager: EntityManager,
    tenantId: string,
    versionId: string,
    costs: ReadonlyMap<string, { cost: number; lists: string[] | typeof ALL_LISTS }>,
    rules: Map<string, ProductPriceRule>,
  ): Promise<void> {
    if (!costs.size) return;
    const editable = new Set(await this.versionListIds(manager, versionId));
    const lists = await this.data.loadLists(tenantId, { ids: [...editable] }, manager);
    const uoms = await this.data.loadUoms([...costs.keys()], manager);
    const own = [...costs].flatMap(([productId, { cost, lists: target }]) => {
      const rule = rules.get(productId) ?? null;
      return this.rules
        .withMirrors(this.rules.marginWrites(productId, cost, rule, lists, uoms.get(productId) ?? []), rule, editable)
        .filter((write) => target === ALL_LISTS || target.includes(write.price_list_id));
    });
    const linked = await this.rules.cascade(manager, tenantId, versionId, editable, own, new Map());
    await this.upsertItems(
      manager,
      versionId,
      await this.onlyPriced(manager, versionId, [...own, ...linked.writes]),
    );
  }

  /** Quita los precios de productos que no tienen precio en esa lista, salvo los pedidos a mano. */
  private async onlyPriced(
    manager: EntityManager,
    versionId: string,
    writes: PriceWrite[],
    asked: ReadonlySet<string> = new Set(),
  ): Promise<PriceWrite[]> {
    if (!writes.length) return writes;
    const rows: Array<{ product_id: string; price_list_id: string }> = await manager.query(
      `SELECT DISTINCT product_id, price_list_id FROM price_list_version_items
       WHERE version_id = ? AND price > 0 AND product_id IN (?)`,
      [versionId, [...new Set(writes.map((write) => write.product_id))]],
    );
    const priced = new Set(rows.map((row) => pairKey(row.product_id, row.price_list_id)));
    return writes.filter((write) => {
      const key = pairKey(write.product_id, write.price_list_id);
      return priced.has(key) || asked.has(key);
    });
  }

  /** Precios de un producto dependiente tomados de los que ya tiene su origen en la versión. */
  private async sourceWrites(
    manager: EntityManager,
    versionId: string,
    rule: ProductPriceRule,
    editable: ReadonlySet<string>,
    uoms: ProductUomView[],
  ): Promise<PriceWrite[]> {
    const source = rule.source;
    if (!source) return [];
    const sourceUom = largestUom((await this.data.loadUoms([source.product_id], manager)).get(source.product_id) ?? []);
    const items: Array<{ price_list_id: string; price: string }> = await manager.query(
      `SELECT price_list_id, price FROM price_list_version_items
       WHERE version_id = ? AND product_id = ? AND product_uom_id = ? AND price > 0`,
      [versionId, source.product_id, sourceUom?.id ?? ''],
    );
    const baseFactor = uoms[0]?.factor ?? 1;
    return items
      .filter((item) => editable.has(item.price_list_id))
      .flatMap((item) =>
        uoms.map((uom) => ({
          product_id: rule.product_id,
          price_list_id: item.price_list_id,
          product_uom_id: uom.id,
          price: roundUnitAmount(
            fromSource(Number(item.price), source.operation, source.value) * (uom.factor / baseFactor),
          ),
        })),
      );
  }

  /** `purchasedAt` = el costo viene de Compras; sin él es un ajuste hecho en el borrador. */
  private async saveLinkedCosts(
    manager: EntityManager,
    versionId: string,
    costs: Map<string, number>,
    purchasedAt: Date | null,
  ): Promise<void> {
    for (const [productId, cost] of costs) {
      if (purchasedAt) {
        await manager.query(
          `UPDATE price_list_version_costs SET purchase_cost = ?, purchase_cost_at = ?
           WHERE version_id = ? AND product_id = ?`,
          [cost, purchasedAt, versionId, productId],
        );
      }
      await manager.query(
        `UPDATE price_list_version_costs
         SET average_cost = ?,
             average_is_manual = IF(purchase_cost IS NOT NULL AND ABS(purchase_cost - ?) <= ${COST_EPSILON}, 0, 1)
         WHERE version_id = ? AND product_id = ?`,
        [cost, cost, versionId, productId],
      );
    }
  }

  private async upsertItems(
    manager: EntityManager,
    versionId: string,
    writes: PriceWrite[],
  ): Promise<void> {
    for (let index = 0; index < writes.length; index += CHUNK) {
      const chunk = writes.slice(index, index + CHUNK);
      const params: unknown[] = [];
      for (const row of chunk) {
        params.push(randomUUID(), versionId, row.product_id, row.price_list_id, row.product_uom_id, row.price);
      }
      await manager.query(
        `INSERT INTO price_list_version_items (
           id, version_id, product_id, price_list_id, product_uom_id, price, previous_price, updated_at
         ) VALUES ${chunk.map(() => '(?, ?, ?, ?, ?, ?, NULL, NOW())').join(', ')}
         ON DUPLICATE KEY UPDATE price = VALUES(price), updated_at = NOW()`,
        params,
      );
    }
  }
}

// -----------------------------------------------------------------------------
// Utilidades
// -----------------------------------------------------------------------------

const pairKey = (productId: string, listId: string): string => `${productId}:${listId}`;

/** Listas cuyo precio se puso con otro costo (o de las que no se sabe con cuál). */
export function outdatedLists(
  productId: string,
  cost: number,
  listIds: string[],
  published: ReadonlyMap<string, ReadonlyMap<string, number>>,
): string[] {
  return listIds.filter((listId) => differs(cost, published.get(listId)?.get(productId) ?? null));
}

export function jsonIds(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function toNumber(value: string | number | null | undefined): number | null {
  if (value == null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function differs(a: number | null, b: number | null): boolean {
  return a == null || b == null ? a !== b : Math.abs(a - b) > COST_EPSILON;
}

/** Las compras vienen por unidad base; el costo base se captura por presentación (caja, docena). */
function perPresentation(cost: number | null, divisor: number): number | null {
  return cost == null ? null : roundUnitAmount(cost * divisor);
}

function nullableAmount(value: number | null): number | null {
  return value == null ? null : roundUnitAmount(value);
}

function isTrue(value: unknown): boolean {
  return value === true || value === 1 || value === '1';
}

function nullableDate(value: string | null | undefined): string | null {
  return value ? String(value) : null;
}

export function dateOnly(value: string): string {
  return String(value).slice(0, 10);
}

/** Hoy en Tijuana: el servidor corre en UTC y desde la tarde ya sería mañana. */
export function todayText(): string {
  return localStamp(new Date()).slice(0, 10);
}

/** Fecha y hora de Tijuana de un `datetime` en UTC. */
export function scheduledStamp(value: string | null | undefined): string | null {
  return value ? localStamp(new Date(`${String(value).slice(0, 19).replace(' ', 'T')}Z`)) : null;
}

function assertNotScheduled(record: { scheduled_at: string | null }): void {
  const stamp = scheduledStamp(record.scheduled_at);
  if (!stamp) return;
  const [date, time] = stamp.split('T');
  throw new BadRequestException(`Está programada para ${effectiveText(date, time)}. Quita la programación para cambiarla.`);
}

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const next = new Date(y, m - 1, d + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
}

function assertRange(from: string, to: string | null): void {
  if (to && to < from) {
    throw new BadRequestException('La vigencia termina antes de empezar.');
  }
}

/** "Semana 49 · 2026" según la semana ISO de la fecha de inicio. */
export function defaultVersionName(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1, d));
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `Semana ${week} · ${target.getUTCFullYear()}`;
}

function sqlDateTime(value: string): string | null {
  if (!value) return null;
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value.slice(0, 19);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
