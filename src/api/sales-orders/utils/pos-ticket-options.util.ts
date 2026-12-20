/**
 * Qué lleva el ticket del punto de venta. Se configura en cascada:
 * sucursal → razón social → organización → completo (valores por defecto).
 * Cada nivel guarda solo lo que cambia; lo que no trae lo hereda del nivel de arriba.
 */
export interface PosTicketOptions {
  /** Texto del encabezado en lugar de la razón social (ej. "La Góndola de la Venecia"). Vacío = razón social. */
  header_text: string;
  show_rfc: boolean;
  show_date: boolean;
  show_address: boolean;
  show_phone: boolean;
  /** Encabezados DESCRIPCION / CANT. / PRECIO / TOTAL. */
  show_column_headers: boolean;
  /** Cantidad y precio unitario en cada renglón; apagado = nombre y total del renglón. */
  show_quantity_price: boolean;
  /** Subtotal, descuentos e IVA; el Total siempre sale. */
  show_totals_breakdown: boolean;
  /** Formas de pago, recibido y cambio. */
  show_payments: boolean;
  /** Renglones y cantidad total. */
  show_counts: boolean;
  /** No. de caja, recibo, cajero y quién atendió. */
  show_sale_info: boolean;
  /** Cliente, teléfono y RFC del cliente. */
  show_customer: boolean;
  /** Observaciones de la venta. */
  show_notes: boolean;
  /** Mensaje de despedida (una línea por renglón). Vacío = sin mensaje. */
  footer_text: string;
  /** Bloque "Factura tu compra" con QR y folio. */
  show_invoice_qr: boolean;
  /** Letra en negrita en todo el ticket (más gruesa; útil en impresoras que salen delgadas). */
  text_bold: boolean;
  /** Letra alta (doble alto, mismo ancho): más grande sin perder las columnas. */
  text_tall: boolean;
}

export const DEFAULT_FOOTER_TEXT = [
  '¡GRACIAS POR SU PREFERENCIA!',
  'REVISE SU CAMBIO Y SU MERCANCIA',
  'NO HAY CAMBIOS NI DEVOLUCIONES',
].join('\n');

/** Ticket completo: como se imprimía antes de esta configuración. */
export const FULL_TICKET_OPTIONS: PosTicketOptions = {
  header_text: '',
  show_rfc: true,
  show_date: true,
  show_address: true,
  show_phone: true,
  show_column_headers: true,
  show_quantity_price: true,
  show_totals_breakdown: true,
  show_payments: true,
  show_counts: true,
  show_sale_info: true,
  show_customer: true,
  show_notes: true,
  footer_text: DEFAULT_FOOTER_TEXT,
  show_invoice_qr: true,
  text_bold: false,
  text_tall: false,
};

/** Ticket corto: nombre de la empresa, productos con su precio y total. */
export const SHORT_TICKET_OPTIONS: PosTicketOptions = {
  ...FULL_TICKET_OPTIONS,
  show_rfc: false,
  show_date: true,
  show_address: false,
  show_phone: false,
  show_column_headers: false,
  show_quantity_price: false,
  show_totals_breakdown: false,
  show_payments: false,
  show_counts: false,
  show_sale_info: false,
  show_customer: false,
  show_notes: false,
  footer_text: '',
  show_invoice_qr: false,
};

const BOOLEAN_KEYS = Object.keys(FULL_TICKET_OPTIONS).filter(
  (key) => typeof FULL_TICKET_OPTIONS[key as keyof PosTicketOptions] === 'boolean',
) as (keyof PosTicketOptions)[];
const TEXT_LIMITS: Partial<Record<keyof PosTicketOptions, number>> = { header_text: 60, footer_text: 400 };

/** Limpia lo que llega de la pantalla o de la base: solo llaves conocidas y tipos correctos. */
export function sanitizeTicketOptions(raw: unknown): Partial<PosTicketOptions> {
  if (!raw || typeof raw !== 'object') return {};
  const source = raw as Record<string, unknown>;
  const out: Partial<PosTicketOptions> = {};
  for (const key of BOOLEAN_KEYS) {
    if (typeof source[key] === 'boolean') (out as Record<string, unknown>)[key] = source[key];
  }
  for (const [key, max] of Object.entries(TEXT_LIMITS)) {
    const value = source[key];
    if (typeof value === 'string') {
      (out as Record<string, unknown>)[key] = value.replace(/\r/g, '').slice(0, max ?? 60);
    }
  }
  return out;
}

export interface PosTicketSettingsRowLike {
  fiscal_configuration_id: string | null;
  billing_branch_id: string | null;
  options: unknown;
}

/** Opciones efectivas para una venta: completo ← organización ← razón social ← sucursal. */
export function resolveTicketOptions(
  rows: PosTicketSettingsRowLike[],
  fiscalConfigurationId: string | null | undefined,
  billingBranchId: string | null | undefined,
): PosTicketOptions {
  const parse = (value: unknown) => {
    if (typeof value === 'string') {
      try {
        return sanitizeTicketOptions(JSON.parse(value));
      } catch {
        return {};
      }
    }
    return sanitizeTicketOptions(value);
  };
  const org = rows.find((r) => !r.fiscal_configuration_id && !r.billing_branch_id);
  const fiscal = fiscalConfigurationId
    ? rows.find((r) => r.fiscal_configuration_id === fiscalConfigurationId && !r.billing_branch_id)
    : undefined;
  const branch = billingBranchId ? rows.find((r) => r.billing_branch_id === billingBranchId) : undefined;
  return {
    ...FULL_TICKET_OPTIONS,
    ...(org ? parse(org.options) : {}),
    ...(fiscal ? parse(fiscal.options) : {}),
    ...(branch ? parse(branch.options) : {}),
  };
}
