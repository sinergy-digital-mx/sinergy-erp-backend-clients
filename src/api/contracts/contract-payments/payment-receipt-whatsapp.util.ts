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
  payment_number?: string | number | null;
  contract_number?: string | null;
  amount_paid?: string | null;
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

/** Texto corto que acompaña al PDF: "Recibo de pago #N · CONT-XXX · $monto USD". */
export function buildReceiptWhatsappCaption(input: ReceiptWhatsappCaptionInput): string {
  const label =
    input.kind === 'downpayment'
      ? 'Recibo de enganche'
      : input.kind === 'hoa'
        ? 'Recibo de cuota HOA'
        : 'Recibo de pago';
  const number = String(input.payment_number ?? '').trim();
  const parts = [
    number ? `${label} #${number}` : label,
    String(input.contract_number ?? '').trim(),
    String(input.amount_paid ?? '').trim(),
  ].filter(Boolean);
  return parts.join(' · ');
}
