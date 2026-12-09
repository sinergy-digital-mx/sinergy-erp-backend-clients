import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Product } from '../../../entities/products/product.entity';
import { roundUnitAmount } from '../../../common/utils/unit-amount.util';
import { PriceUpdateDataService, PurchaseCost } from '../../price-updates/services/price-update-data.service';
import { meanCost, priceFromMargin } from '../../price-updates/utils/price-update.util';

export type ProductAnalysisCostSource = 'purchases' | 'vendor_costs' | null;

export interface ProductAnalysisListPrice {
  price_list_id: string;
  price_list_name: string;
  label: string;
  /** Margen configurado en la lista (Gestionar listas de precios). */
  list_margin_percent: number | null;
  price: number | null;
  /** Margen real del precio actual contra el costo promedio: (precio / costo − 1) × 100. */
  actual_margin_percent: number | null;
}

export interface ProductAnalysisUom {
  product_uom_id: string;
  uom_name: string;
  factor: number;
  is_base: boolean;
  average_cost: number | null;
  last_cost: number | null;
  recommended_price: number | null;
  prices: ProductAnalysisListPrice[];
}

export interface ProductAnalysisResponse {
  product_id: string;
  target_margin_percent: number | null;
  cost_source: ProductAnalysisCostSource;
  base_uom_name: string | null;
  /** Costo promedio en la unidad base. */
  average_cost: number | null;
  last_cost: number | null;
  last_purchase: { folio: string; purchased_at: string } | null;
  purchases: Array<{ folio: string; purchased_at: string; base_cost: number }>;
  uoms: ProductAnalysisUom[];
  empty_reason: string | null;
}

/**
 * PRE-03 · Pestaña "Análisis" del catálogo.
 * Costo promedio = promedio de las dos últimas compras Recibidas en unidad base: el mismo que usa
 * Actualización de precios (`PriceUpdateDataService.loadPurchases` + `meanCost`). Sin compras, se
 * usa el promedio de costos de proveedor (MXN). El precio recomendado usa la misma fórmula que las
 * listas con margen: costo × (factor / factor base) × (1 + margen / 100).
 */
@Injectable()
export class ProductAnalysisService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly priceData: PriceUpdateDataService,
  ) {}

  async getAnalysis(productId: string, tenantId: string): Promise<ProductAnalysisResponse> {
    const product = await this.dataSource
      .getRepository(Product)
      .findOne({ where: { id: productId, tenant_id: tenantId } });
    if (!product) {
      throw new NotFoundException(`Producto con ID ${productId} no encontrado`);
    }

    const [uomMap, purchaseMap, lists, prices] = await Promise.all([
      this.priceData.loadUoms([product.id]),
      this.priceData.loadPurchases(tenantId, [product.id]),
      this.priceData.loadLists(tenantId, { activeOnly: true }),
      this.loadPrices(product.id),
    ]);
    const uoms = uomMap.get(product.id) ?? [];
    const purchases: PurchaseCost[] = purchaseMap.get(product.id) ?? [];
    const baseUom = uoms.find((uom) => uom.is_base) ?? uoms[0] ?? null;
    const baseFactor = baseUom?.factor ?? 1;

    let costSource: ProductAnalysisCostSource = null;
    let averageCost = meanCost(purchases.map((purchase) => purchase.base_cost));
    let lastCost: number | null = purchases[0]?.base_cost ?? null;
    if (averageCost != null) {
      costSource = 'purchases';
    } else {
      const vendor = await this.loadVendorBaseCost(product.id, baseFactor);
      if (vendor != null) {
        averageCost = vendor;
        lastCost = null;
        costSource = 'vendor_costs';
      }
    }

    const target = product.target_margin_percent;
    const scale = (cost: number | null, factor: number) =>
      cost == null ? null : roundUnitAmount(cost * ((factor > 0 ? factor : 1) / (baseFactor > 0 ? baseFactor : 1)));

    const uomRows: ProductAnalysisUom[] = uoms.map((uom) => {
      const uomCost = scale(averageCost, uom.factor);
      return {
        product_uom_id: uom.id,
        uom_name: uom.name,
        factor: uom.factor,
        is_base: uom.is_base,
        average_cost: uomCost,
        last_cost: scale(lastCost, uom.factor),
        recommended_price:
          averageCost != null && target != null
            ? priceFromMargin(averageCost, target, uom.factor, baseFactor)
            : null,
        prices: lists.map((list) => {
          const price = prices.get(`${list.id}|${uom.id}`) ?? null;
          return {
            price_list_id: list.id,
            price_list_name: list.name,
            label: list.label,
            list_margin_percent: list.margin_percent,
            price,
            actual_margin_percent:
              price != null && uomCost != null && uomCost > 0
                ? Math.round((price / uomCost - 1) * 10000) / 100
                : null,
          };
        }),
      };
    });

    return {
      product_id: product.id,
      target_margin_percent: target,
      cost_source: costSource,
      base_uom_name: baseUom?.name ?? null,
      average_cost: averageCost,
      last_cost: lastCost,
      last_purchase: purchases[0]
        ? { folio: purchases[0].folio, purchased_at: purchases[0].purchased_at }
        : null,
      purchases: purchases.map(({ folio, purchased_at, base_cost }) => ({ folio, purchased_at, base_cost })),
      uoms: uomRows,
      empty_reason: !uoms.length
        ? 'El producto no tiene unidades. Asigna una en la pestaña Unidades.'
        : averageCost == null
          ? 'Sin compras recibidas ni costos de proveedor: no hay costo promedio para calcular.'
          : null,
    };
  }

  /** Precio actual (sin impuestos) por lista y unidad. */
  private async loadPrices(productId: string): Promise<Map<string, number>> {
    const rows = (await this.dataSource.query(
      `SELECT price_list_id, product_uom_id, price FROM product_prices WHERE product_id = ?`,
      [productId],
    )) as Array<{ price_list_id: string; product_uom_id: string; price: string | number }>;
    const map = new Map<string, number>();
    for (const row of rows) {
      const value = Number(row.price);
      if (Number.isFinite(value)) map.set(`${row.price_list_id}|${row.product_uom_id}`, value);
    }
    return map;
  }

  /** Promedio de costos de proveedor en MXN, llevado a la unidad base. */
  private async loadVendorBaseCost(productId: string, baseFactor: number): Promise<number | null> {
    const rows = (await this.dataSource.query(
      `SELECT pvc.cost, pu.factor
       FROM product_vendor_costs pvc
       INNER JOIN product_uoms pu ON pu.id = pvc.product_uom_id
       WHERE pvc.product_id = ? AND pvc.currency = 'MXN'`,
      [productId],
    )) as Array<{ cost: string | number; factor: string | number }>;
    const base = baseFactor > 0 ? baseFactor : 1;
    return meanCost(
      rows.map((row) => {
        const factor = Number(row.factor) > 0 ? Number(row.factor) : 1;
        const cost = Number(row.cost);
        return Number.isFinite(cost) ? (cost / factor) * base : null;
      }),
    );
  }
}
