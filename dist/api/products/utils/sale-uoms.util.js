"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildSaleUoms = buildSaleUoms;
exports.rowSaleUoms = rowSaleUoms;
function buildSaleUoms(units, prices) {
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
function rowSaleUoms(row, uoms) {
    const own = uoms.find((uom) => uom.product_uom_id === row.product_uom_id);
    if (!own)
        return [];
    const others = row.sells_by_measure ? [] : uoms.filter((uom) => uom !== own);
    const inBase = row.total_available_quantity == null ? null : Number(row.total_available_quantity) * own.factor;
    return [
        {
            ...own,
            suggested_unit_price: row.suggested_unit_price ?? null,
            suggested_iva_percentage: row.suggested_iva_percentage ?? null,
            suggested_ieps_percentage: row.suggested_ieps_percentage ?? null,
            pricing_options: (row.pricing_options ?? []),
        },
        ...others,
    ].map((uom) => ({
        ...uom,
        available_quantity: inBase == null ? null : String(Number((inBase / uom.factor).toFixed(3))),
    }));
}
//# sourceMappingURL=sale-uoms.util.js.map