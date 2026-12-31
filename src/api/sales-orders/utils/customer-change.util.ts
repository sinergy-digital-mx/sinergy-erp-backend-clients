export interface CustomerChangeFacts {
  type: string | null;
  status: string;
  paymentStatus: string;
  payments: number;
  invoices: number;
  documents: number;
  stops: number;
}

const OPEN_STATUSES = ['Creada', 'Reservada', 'En Selección'];

/** Por qué la orden ya no puede cambiar de cliente. null = sí se puede. */
export function customerChangeBlock(facts: CustomerChangeFacts): string | null {
  if (facts.type === 'POS') return 'Una venta de punto de venta no puede cambiar de cliente.';
  if (!OPEN_STATUSES.includes(facts.status)) return `La orden está ${facts.status}: ya no se puede cambiar el cliente.`;
  if (facts.payments > 0 || facts.paymentStatus !== 'Pendiente') return 'La orden ya tiene pagos: no se puede cambiar el cliente.';
  if (facts.invoices > 0) return 'La orden ya tiene factura: cancélala antes de cambiar el cliente.';
  if (facts.documents > 0) return 'La orden ya tiene remisión o notificación: no se puede cambiar el cliente.';
  if (facts.stops > 0) return 'La orden ya está en un envío: sácala antes de cambiar el cliente.';
  return null;
}
