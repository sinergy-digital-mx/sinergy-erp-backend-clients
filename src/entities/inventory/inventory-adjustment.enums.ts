/** Estado del ajuste de inventario. Rechazar lo regresa a borrador con el motivo. */
export enum InventoryAdjustmentStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  POSTED = 'posted',
  CANCELLED = 'cancelled',
}

/** Tipo de renglón del ajuste. */
export enum InventoryAdjustmentLineType {
  /** Pasa existencia de un lote (producto mal capturado) a un lote nuevo de otro producto. */
  RECLASSIFICATION = 'reclassification',
  /** Crea un lote nuevo con costo capturado a mano (mercancía no registrada). */
  MANUAL_ENTRY = 'manual_entry',
}

/** Motivo del renglón. "other" exige nota. */
export enum InventoryAdjustmentReason {
  CAPTURE_ERROR = 'capture_error',
  COUNT_SURPLUS = 'count_surplus',
  UNDOCUMENTED_RETURN = 'undocumented_return',
  OTHER = 'other',
}

export const INVENTORY_ADJUSTMENT_STATUS_LABELS: Record<InventoryAdjustmentStatus, string> = {
  [InventoryAdjustmentStatus.DRAFT]: 'Borrador',
  [InventoryAdjustmentStatus.SUBMITTED]: 'En autorización',
  [InventoryAdjustmentStatus.POSTED]: 'Autorizado',
  [InventoryAdjustmentStatus.CANCELLED]: 'Cancelado',
};

export const INVENTORY_ADJUSTMENT_LINE_TYPE_LABELS: Record<InventoryAdjustmentLineType, string> = {
  [InventoryAdjustmentLineType.RECLASSIFICATION]: 'Reclasificación',
  [InventoryAdjustmentLineType.MANUAL_ENTRY]: 'Entrada manual',
};

export const INVENTORY_ADJUSTMENT_REASON_LABELS: Record<InventoryAdjustmentReason, string> = {
  [InventoryAdjustmentReason.CAPTURE_ERROR]: 'Corrección de captura',
  [InventoryAdjustmentReason.COUNT_SURPLUS]: 'Sobrante de conteo',
  [InventoryAdjustmentReason.UNDOCUMENTED_RETURN]: 'Devolución sin documento',
  [InventoryAdjustmentReason.OTHER]: 'Otro',
};

/** Etiqueta del lote creado por un ajuste (`inv_s_batches.source_tag_identifier`). */
export const INVENTORY_ADJUSTMENT_BATCH_TAG = 'AJUSTE';
