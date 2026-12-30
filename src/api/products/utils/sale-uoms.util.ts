/** Precio de una lista para una unidad del producto. */
export interface SaleUomPriceOption {
  product_uom_id: string;
  price: string;
  iva_percentage: string;
  ieps_percentage: string;
  [key: string]: unknown;
}

/** Unidad en que se puede vender el producto, con sus propios precios. */
export interface SaleUom {
  id: string;
  product_uom_id: string;
  uom_id: string;
  uom_name: string;
  /** Cuántas unidades base contiene. */
  factor: number;
  is_base: boolean;
  suggested_unit_price: string | null;
  suggested_iva_percentage: string | null;
  suggested_ieps_percentage: string | null;
  pricing_options: SaleUomPriceOption[];
  /** Existencia expresada en esta unidad; null en servicios. */
  available_quantity?: string | null;
}

export interface SaleUomSource {
  id: string;
  uom_catalog_id: string;
  uom_name: string;
  factor: number | string | null;
  is_base: boolean;
}

/** Cada unidad lleva solo sus precios; la base va primero y las demás por factor. */
export function buildSaleUoms(units: SaleUomSource[], prices: SaleUomPriceOption[]): SaleUom[] {
  return units
    .map((unit) => {
      const options = prices.filter((price) => price.product_uom_id === unit.id);
      const first = options[0] ?? null;
      const isBase = !!unit.is_base;
      return {
        id: unit.id,
        product_uom_id: unit.id,
        uom_id: unit.uom_catalog_id,
        uom_name: unit.uom_name,
        factor: isBase ? 1 : Number(unit.factor) || 1,
        is_base: isBase,
        suggested_unit_price: first?.price ?? null,
        suggested_iva_percentage: first?.iva_percentage ?? null,
        suggested_ieps_percentage: first?.ieps_percentage ?? null,
        pricing_options: options,
      };
    })
    .sort((a, b) => Number(b.is_base) - Number(a.is_base) || a.factor - b.factor);
}

/**
 * Unidades para un renglón del catálogo: la del renglón (la del lote o la base) queda primero con
 * sus precios tal cual, y la existencia se convierte a cada unidad. Lo que se vende por medida
 * (tablas de largo variable) solo se ofrece en su unidad.
 */
export function rowSaleUoms(
  row: {
    product_uom_id: string;
    pricing_options?: unknown[];
    suggested_unit_price?: string | null;
    suggested_iva_percentage?: string | null;
    suggested_ieps_percentage?: string | null;
    total_available_quantity?: string | null;
    sells_by_measure?: boolean;
  },
  uoms: SaleUom[],
): SaleUom[] {
  const own = uoms.find((uom) => uom.product_uom_id === row.product_uom_id);
  if (!own) return [];
  const others = row.sells_by_measure ? [] : uoms.filter((uom) => uom !== own);
  const inBase = row.total_available_quantity == null ? null : Number(row.total_available_quantity) * own.factor;
  return [
    {
      ...own,
      suggested_unit_price: row.suggested_unit_price ?? null,
      suggested_iva_percentage: row.suggested_iva_percentage ?? null,
      suggested_ieps_percentage: row.suggested_ieps_percentage ?? null,
      pricing_options: (row.pricing_options ?? []) as SaleUomPriceOption[],
    },
    ...others,
  ].map((uom) => ({
    ...uom,
    available_quantity: inBase == null ? null : String(Number((inBase / uom.factor).toFixed(3))),
  }));
}
