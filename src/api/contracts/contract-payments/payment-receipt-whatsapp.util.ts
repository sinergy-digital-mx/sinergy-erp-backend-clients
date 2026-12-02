import { normalizeWhatsappPhone } from '../../whatsapp/utils/whatsapp.util';

/** Campos de teléfono del cliente que usa el envío por WhatsApp. */
export interface ReceiptWhatsappCustomerPhones {
  phone?: string | null;
  phone_code?: string | null;
  additional_phone?: string | null;
  additional_phone_code?: string | null;
}

export interface ReceiptWhatsappCaptionInput {
  kind: 'payment' | 'downpayment' | 'hoa';
  /** Nombre de pila para el saludo; vacío → "Hola 👋". */
  first_name?: string | null;
  payment_number?: string | number | null;
  contract_number?: string | null;
  /** "lote 1, manzana 6" o el código del lote. */
  lot?: string | null;
  amount_paid?: string | null;
  payment_date?: string | null;
  payment_method?: string | null;
  /** Razón social que firma el mensaje. */
  organization_name?: string | null;
}

/**
 * Teléfono del cliente para WhatsApp: el principal y, si falta, el adicional.
 * Si el número tiene 10 dígitos o menos y hay lada guardada, se antepone la lada.
 */
export function customerWhatsappPhone(customer?: ReceiptWhatsappCustomerPhones | null): string {
  if (!customer) return '';
  const candidates: Array<[unknown, unknown]> = [
    [customer.phone, customer.phone_code],
    [customer.additional_phone, customer.additional_phone_code],
  ];
  for (const [phone, code] of candidates) {
    const digits = String(phone ?? '').replace(/\D/g, '');
    if (!digits) continue;
    const codeDigits = String(code ?? '').replace(/\D/g, '');
    return digits.length <= 10 && codeDigits ? `${codeDigits}${digits}` : digits;
  }
  return '';
}

/**
 * Resuelve el destino: el teléfono escrito o el del cliente, normalizado
 * (10 dígitos de México → 52…). Devuelve un motivo en español si no es válido.
 */
export function resolveReceiptWhatsappPhone(
  input: string | null | undefined,
  customer?: ReceiptWhatsappCustomerPhones | null,
  defaultCountryCode?: string,
): { phone: string } | { error: string } {
  const typed = String(input ?? '').trim();
  const raw = typed || customerWhatsappPhone(customer);
  if (!raw) {
    return { error: 'Indica un teléfono. El cliente no tiene uno registrado.' };
  }
  const phone = normalizeWhatsappPhone(raw, defaultCountryCode || undefined);
  if (!phone) return { error: 'El número de teléfono no es válido.' };
  return { phone };
}

const CONCEPTS: Record<ReceiptWhatsappCaptionInput['kind'], string> = {
  payment: 'pago',
  downpayment: 'pago de enganche',
  hoa: 'cuota HOA',
};

/** Etiqueta corta del concepto: "Pago #3", "Enganche #2", "Cuota HOA #1". */
export function receiptConceptLabel(
  kind: ReceiptWhatsappCaptionInput['kind'],
  paymentNumber?: string | number | null,
): string {
  const label = kind === 'downpayment' ? 'Enganche' : kind === 'hoa' ? 'Cuota HOA' : 'Pago';
  const number = String(paymentNumber ?? '').trim();
  return number ? `${label} #${number}` : label;
}

/** Primer nombre del cliente para el saludo. */
export function customerFirstName(name?: string | null): string {
  return String(name ?? '').trim().split(/\s+/)[0] ?? '';
}

/**
 * Texto que acompaña a la imagen del recibo: saludo, concepto, contrato y lote,
 * monto, fecha, forma de pago y firma con la razón social.
 */
export function buildReceiptWhatsappCaption(input: ReceiptWhatsappCaptionInput): string {
  const name = String(input.first_name ?? '').trim();
  const number = String(input.payment_number ?? '').trim();
  const contract = String(input.contract_number ?? '').trim();
  const lot = String(input.lot ?? '').trim();
  const concept = `${CONCEPTS[input.kind]}${number ? ` #${number}` : ''}`;
  let detail = `Te compartimos el recibo de tu ${concept}`;
  if (contract) detail += ` del contrato ${contract}`;
  if (lot) detail += ` (${lot})`;

  const lines = [name ? `Hola ${name}, 👋` : 'Hola, 👋', `${detail}.`, ''];
  const amount = String(input.amount_paid ?? '').trim();
  const date = String(input.payment_date ?? '').trim();
  const method = String(input.payment_method ?? '').trim();
  if (amount) lines.push(`Monto: *${amount}*`);
  if (date && date !== '—') lines.push(`Fecha: ${date}`);
  if (method) lines.push(`Forma de pago: ${method.charAt(0).toUpperCase()}${method.slice(1)}`);
  lines.push('', '¡Gracias por tu pago!');
  const org = String(input.organization_name ?? '').trim();
  if (org) lines.push(`— ${org}`);
  return lines.join('\n');
}
