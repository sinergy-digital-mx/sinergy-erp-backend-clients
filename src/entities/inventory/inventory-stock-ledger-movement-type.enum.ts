/**
 * Tipos de movimiento del kardex (libro append-only de existencias).
 */
export enum InventoryStockLedgerMovementType {
  PURCHASE_RECEIPT = 'purchase_receipt',
  IMPORT = 'import',
  SALE = 'sale',
  SALE_REVERSAL = 'sale_reversal',
  TRANSFER_IN = 'transfer_in',
  TRANSFER_OUT = 'transfer_out',
  AUDIT_ADJUSTMENT = 'audit_adjustment',
  OPENING_BALANCE = 'opening_balance',
  PURCHASE_REVERSAL = 'purchase_reversal',
  /** Salida por merma (recepción o inventario). */
  WASTE = 'waste',
  /** Entrada manual autorizada (ajuste AJI). */
  MANUAL_ENTRY = 'manual_entry',
  /** Reclasificación (ajuste AJI): salida del producto mal capturado y entrada del correcto. */
  RECLASSIFICATION = 'reclassification',
}
