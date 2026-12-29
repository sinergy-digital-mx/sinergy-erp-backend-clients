/** Utilidades puras de ajustes de inventario (costeo de reclasificación). */

export function roundAdjustmentQty(value: number): number {
  return parseFloat((Number.isFinite(value) ? value : 0).toFixed(3));
}

export function roundAdjustmentMoney(value: number): number {
  return parseFloat((Number.isFinite(value) ? value : 0).toFixed(4));
}

/**
 * Costo unitario del lote nuevo en una reclasificación: el valor que sale del lote
 * origen (costo origen × cantidad que sale) se reparte entre la cantidad que entra.
 * Así el valor total del inventario no cambia aunque las unidades sean distintas.
 * Sin costo en el origen regresa null.
 */
export function computeReclassifiedUnitCost(
  sourceUnitCost: number | null | undefined,
  sourceQuantity: number,
  destinationQuantity: number,
): number | null {
  if (sourceUnitCost == null || !Number.isFinite(sourceUnitCost)) {
    return null;
  }
  if (!(sourceQuantity > 0) || !(destinationQuantity > 0)) {
    return null;
  }
  return roundAdjustmentMoney((sourceUnitCost * sourceQuantity) / destinationQuantity);
}
