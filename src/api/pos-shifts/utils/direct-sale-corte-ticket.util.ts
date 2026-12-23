import { compactMoneyLine, formatMoney } from '../../sales-orders/utils/escpos.util';
import { POS_CALENDAR_TIMEZONE } from './unclosed-shift-alert';

export interface DirectCorteSaleRow {
  folio: string;
  created_at: Date | string;
  total: number;
}

export interface DirectCorteProductRow {
  name: string;
  quantity: number;
  total: number;
}

export interface DirectCorteTicketInput {
  number: number;
  shiftDate: string;
  openedAt: Date | string;
  closedAt: Date | string | null;
  sales: DirectCorteSaleRow[];
  products: DirectCorteProductRow[];
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** La base regresa «2026-12-16 00:40:24» (UTC, sin zona): se lee como UTC y no como hora local. */
export function toUtcDate(value: Date | string): Date {
  if (value instanceof Date) return value;
  const text = String(value).trim();
  return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(text) ? text : `${text.replace(' ', 'T')}Z`);
}

/** Hora de 12 h en la zona del POS: «4:06 pm». */
export function formatCorteTime(value: Date | string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: POS_CALENDAR_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(toUtcDate(value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('hour')}:${get('minute')} ${get('dayPeriod').toLowerCase()}`;
}

/** «2026-12-15» → «15 dic 2026». */
export function formatCorteDate(shiftDate: string): string {
  const [y, m, d] = String(shiftDate).slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[(m || 1) - 1]} ${y}`;
}

function formatQuantity(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(3).replace(/\.?0+$/, '');
}

/**
 * Cuerpo del ticket de corte de venta directa (sin encabezado): marcas de estilo del ticket POS
 * (!C! centrado, !CB! centrado negrita, !N! normal). Lista cada venta y el resumen por producto.
 */
export function buildDirectCorteTicketLines(input: DirectCorteTicketInput): string[] {
  const total = input.sales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);
  const lines: string[] = [
    `!CB!CORTE ${input.number} - ${formatCorteDate(input.shiftDate)}`,
    `!C!${formatCorteTime(input.openedAt)} a ${input.closedAt ? formatCorteTime(input.closedAt) : 'abierto'}`,
    '',
    `!N!${compactMoneyLine('VENTA', 'TOTAL')}`,
  ];
  if (!input.sales.length) {
    lines.push('!N!Sin ventas');
  }
  for (const sale of input.sales) {
    lines.push(`!N!${compactMoneyLine(`${sale.folio}  ${formatCorteTime(sale.created_at)}`, formatMoney(Number(sale.total || 0)))}`);
  }
  if (input.products.length) {
    lines.push('', `!N!${compactMoneyLine('PRODUCTOS', 'TOTAL')}`);
    for (const product of input.products) {
      lines.push(
        `!N!${compactMoneyLine(`${formatQuantity(Number(product.quantity))} ${product.name}`, formatMoney(Number(product.total || 0)))}`,
      );
    }
  }
  lines.push(
    '',
    `!N!${compactMoneyLine('Ventas:', String(input.sales.length))}`,
    `!N!${compactMoneyLine('Total efectivo:', formatMoney(total))}`,
  );
  return lines;
}
