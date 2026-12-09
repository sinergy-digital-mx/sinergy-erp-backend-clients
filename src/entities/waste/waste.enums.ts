/** Origen de la merma. */
export enum WasteSource {
  /** Rechazada al recibir una orden de compra. */
  PURCHASE_RECEIPT = 'purchase_receipt',
  /** Lote que ya estaba en inventario. */
  INVENTORY = 'inventory',
  /** Mercancía devuelta que no se puede vender. */
  RETURN = 'return',
}

/** Motivo de la merma. */
export enum WasteReason {
  QUALITY = 'quality',
  EXPIRATION = 'expiration',
  DAMAGE = 'damage',
  RETURN = 'return',
  OTHER = 'other',
}

/** Seguimiento con el proveedor (solo mermas ligadas a una compra). */
export enum WasteResolutionStatus {
  PENDING = 'pending',
  REPLACED = 'replaced',
  CREDIT_NOTE = 'credit_note',
  ABSORBED = 'absorbed',
}

export const WASTE_REASON_LABELS: Record<WasteReason, string> = {
  quality: 'Calidad',
  expiration: 'Caducidad',
  damage: 'Maltrato',
  return: 'Devolución',
  other: 'Otro',
};

export const WASTE_SOURCE_LABELS: Record<WasteSource, string> = {
  purchase_receipt: 'Recepción de compra',
  inventory: 'Inventario',
  return: 'Devolución',
};
