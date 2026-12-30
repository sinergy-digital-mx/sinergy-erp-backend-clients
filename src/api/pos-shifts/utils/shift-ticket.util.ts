import { compactMoneyLine, wrapLines } from '../../sales-orders/utils/escpos.util';
import { formatCorteDate, formatCorteTime } from './direct-sale-corte-ticket.util';

type Numeric = number | string | null | undefined;

/** Venta, anticipo o abono que entró al corte. */
export interface ShiftTicketEntry {
  kind: string;
  at: Date | string;
  folio: string | null;
  total_mxn: number;
  cash_mxn: number;
  cash_usd: number;
  method_label: string | null;
}

interface ShiftTicketOutflow {
  currency: string;
  amount: number;
  reason_label: string;
  comment: string | null;
}

interface ShiftTicketDenomination {
  currency: string;
  denomination: number;
  bill_count: number;
  amount: number;
}

interface ShiftTicketCancellation {
  at: Date | string;
  folio: string | null;
  amount_mxn: number;
  resolved_by_name: string | null;
}

interface TicketUser {
  first_name?: string | null;
  last_name?: string | null;
}

export interface ShiftTicketPartial {
  partial_number: number;
  created_at: Date | string;
  total_mxn: number;
  total_usd: number;
  usd_exchange_rate: number | null;
  total_in_mxn: number | null;
  notes?: string | null;
  performed_by_user?: TicketUser | null;
  denominations?: ShiftTicketDenomination[];
}

/** Lo que usa el ticket del detalle del corte (`mapDailyShiftDetail`). */
export interface ShiftTicketDetail {
  shift_date: string | null;
  status: string;
  created_at: Date | string;
  closed_at: Date | string | null;
  usd_exchange_rate: number | null;
  terminal_user?: TicketUser | null;
  billing_branch?: { display_name?: string | null } | null;
  opening_fund: { mxn: number; usd: number };
  cash_balance: {
    collected_mxn: number; collected_usd: number;
    removed_mxn: number; removed_usd: number;
    outflow_mxn: number; outflow_usd: number;
    mxn: number; usd: number; total_in_mxn: number;
  };
  closing_summary: {
    delivered_mxn: number; delivered_usd: number; delivered_in_mxn: number;
  } | null;
  cash_drawer: {
    collected_transfer_mxn: Numeric; collected_card_mxn: Numeric;
    collected_check_mxn: Numeric; collected_check_usd: Numeric; collected_credit_mxn: Numeric;
    cash_difference_mxn: Numeric; cash_difference_usd: Numeric;
    expected_cash_mxn: Numeric; expected_cash_usd: Numeric;
    closing_denominations?: ShiftTicketDenomination[] | null;
  };
  partial_shifts: ShiftTicketPartial[];
  segments: Array<{
    partial_number: number | null;
    entries: ShiftTicketEntry[];
    outflows: ShiftTicketOutflow[];
  }>;
  outflows: ShiftTicketOutflow[];
  cancellations?: ShiftTicketCancellation[];
  abonos: ShiftTicketEntry[];
  abonos_totals: { total_mxn: number; cash_mxn?: number; cash_usd?: number };
}

function money(value: Numeric): string {
  const amount = Number(value) || 0;
  const text = Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${amount < -0.004 ? '-' : ''}$${text}`;
}

function usd(value: Numeric): string {
  return `USD ${(Number(value) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function mixed(mxn: Numeric, dollars: Numeric): string {
  return Math.abs(Number(dollars) || 0) > 0.004 ? `${money(mxn)} + ${usd(dollars)}` : money(mxn);
}

function row(label: string, value: string): string {
  // Un texto largo se parte en varios renglones: cada uno lleva su marca de estilo.
  return compactMoneyLine(label, value).split('\n').map((line) => `!N!${line}`).join('\n');
}

function userName(user?: TicketUser | null): string {
  return [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim();
}

/**
 * Diferencia única en pesos: pesos + dólares × tipo de cambio.
 * Sin tipo de cambio los dólares no se pueden sumar y se muestran aparte.
 */
export function shiftDifferenceLabel(mxn: Numeric, dollars: Numeric, rate: number | null): string {
  const label = (value: number, text: string) =>
    Math.abs(value) < 0.005 ? '' : `${value > 0 ? 'Sobra' : 'Falta'} ${text}`;
  const pesos = Math.round(((Number(mxn) || 0) + (Number(dollars) || 0) * (rate ?? 0)) * 100) / 100;
  const loose = rate ? 0 : Number(dollars) || 0;
  return [label(pesos, money(Math.abs(pesos))), label(loose, usd(Math.abs(loose)))].filter(Boolean).join(' / ') || 'Cuadra';
}

function heading(title: string, detail: ShiftTicketDetail): string[] {
  const branch = detail.billing_branch?.display_name?.trim();
  return [
    `!CB!${title}`,
    `!C!${detail.shift_date ? formatCorteDate(detail.shift_date) : ''}`,
    ...(branch ? wrapLines(branch).map((line) => `!C!${line}`) : []),
  ];
}

const sum = (rows: ShiftTicketEntry[], key: 'total_mxn' | 'cash_mxn' | 'cash_usd') =>
  Math.round(rows.reduce((total, item) => total + (Number(item[key]) || 0), 0) * 100) / 100;

/** Forma de pago corta, para que folio, hora, forma y total quepan en un renglón. */
function shortMethod(label: string | null): string {
  return (label ?? '').replace(/Transferencia/g, 'Transf.').replace(/ \+ /g, '+');
}

/** Un renglón por cobro: folio, hora, forma de pago y total. Si no fue todo en pesos en efectivo, abajo va cuánto lo fue. */
function entryLines(entries: ShiftTicketEntry[]): string[] {
  return entries.flatMap((entry) => {
    const method = shortMethod(entry.method_label);
    const label = [entry.folio || '-', formatCorteTime(entry.at), entry.kind === 'advance' ? `Ant. ${method.replace(/Efectivo/g, 'Efec.')}` : method]
      .filter(Boolean)
      .join(' ');
    const hasCash = Math.abs(entry.cash_mxn) > 0.004 || Math.abs(entry.cash_usd) > 0.004;
    const partial = hasCash && Math.abs(entry.cash_mxn - entry.total_mxn) > 0.004;
    return [row(label, money(entry.total_mxn)), ...(partial ? [`!N!   en efectivo ${entry.cash_mxn ? mixed(entry.cash_mxn, entry.cash_usd) : usd(entry.cash_usd)}`] : [])];
  });
}

function entryTotals(label: string, entries: ShiftTicketEntry[]): string[] {
  return [
    row(`${label} (${entries.length}):`, money(sum(entries, 'total_mxn'))),
    row('En efectivo:', mixed(sum(entries, 'cash_mxn'), sum(entries, 'cash_usd'))),
  ];
}

function outflowLines(outflows: ShiftTicketOutflow[]): string[] {
  return outflows.map((outflow) =>
    row(
      `${outflow.reason_label}: ${outflow.comment ?? ''}`.trim(),
      outflow.currency === 'USD' ? usd(outflow.amount) : money(outflow.amount),
    ),
  );
}

/** Todas las ventas del corte, separadas por el parcial que las recogió. */
function dailySalesLines(detail: ShiftTicketDetail): string[] {
  const segments = detail.segments.filter((segment) => segment.entries.length);
  const all = segments.flatMap((segment) => segment.entries);
  if (!all.length) return ['', '!N!VENTAS DEL CORTE', '!N!Sin ventas cobradas'];
  const lines = ['', row('VENTAS DEL CORTE', 'TOTAL')];
  for (const segment of segments) {
    if (detail.partial_shifts.length) {
      lines.push(segment.partial_number == null ? '!N!-- Despues del ultimo parcial' : `!N!-- Parcial ${segment.partial_number}`);
    }
    lines.push(...entryLines(segment.entries));
  }
  return [...lines, '', ...entryTotals('TOTAL', all)];
}

const SIGNATURES = ['', '', '!C!______________________', '!C!Entrega', '', '', '!C!______________________', '!C!Recibe'];

/**
 * Efectivo separado por moneda, como el retiro de papel: billetes en pesos y su total, dólares y su
 * total, y al final los dos juntos en pesos. Sin billetes capturados salen solo los totales.
 */
function cashByCurrencyLines(
  denominations: ShiftTicketDenomination[],
  total: { mxn: number; usd: number; in_mxn: number | null },
  rate: number | null,
): string[] {
  const group = (currency: 'MXN' | 'USD', title: string, amount: number) => {
    const format = currency === 'USD' ? usd : money;
    const rows = denominations
      .filter((item) => (item.currency === 'USD' ? 'USD' : 'MXN') === currency)
      .sort((a, b) => b.denomination - a.denomination);
    // Un conteo que no suma lo mismo (cortes viejos, contados con el fondo) confundiría: solo va el total.
    const matches = Math.abs(rows.reduce((sumOf, item) => sumOf + Number(item.amount), 0) - amount) < 0.01;
    return [
      `!N!EFECTIVO EN ${title}`,
      ...(matches ? rows.map((item) => row(`  ${item.bill_count} x ${format(item.denomination)}`, format(item.amount))) : []),
      row(`TOTAL ${title}:`, format(amount)),
    ];
  };
  const lines = [...group('MXN', 'PESOS', total.mxn), '', ...group('USD', 'DOLARES', total.usd)];
  if (total.in_mxn != null && (rate || Math.abs(total.usd) < 0.005)) {
    lines.push('', row(rate ? `TOTAL GLOBAL (TC ${rate}):` : 'TOTAL GLOBAL:', money(total.in_mxn)));
  }
  return lines;
}

/** La cuenta de una moneda, sin el fondo: entró − parciales − salidas = saldo. */
function balanceLines(
  title: string,
  format: (value: Numeric) => string,
  cash: { collected: number; removed: number; outflow: number; balance: number },
): string[] {
  const moved = [cash.collected, cash.removed, cash.outflow].some((value) => Math.abs(value) > 0.004);
  return [
    `!N!${title}`,
    ...(moved
      ? [
          row('Entro:', format(cash.collected)),
          row('- Parciales:', format(cash.removed)),
          row('- Salidas:', format(cash.outflow)),
        ]
      : []),
    row('= Saldo:', format(cash.balance)),
  ];
}

/** Ventas y anticipos por separado y lo que de verdad se cobró (sin lo vendido a crédito). */
function collectedLines(detail: ShiftTicketDetail): string[] {
  // Se cuentan los mismos cobros que se listan abajo: así el total siempre cuadra con la lista.
  const entries = detail.segments.flatMap((segment) => segment.entries);
  const sales = entries.filter((entry) => entry.kind === 'sale');
  const advances = entries.filter((entry) => entry.kind === 'advance');
  const credit = Number(detail.cash_drawer.collected_credit_mxn) || 0;
  return [
    row(`Ventas cobradas (${sales.length}):`, money(sum(sales, 'total_mxn'))),
    row(`Anticipos (${advances.length}):`, money(sum(advances, 'total_mxn'))),
    ...(credit > 0.004 ? [row('- Vendido a credito:', money(credit))] : []),
    row('TOTAL COBRADO:', money(sum(sales, 'total_mxn') + sum(advances, 'total_mxn') - credit)),
  ];
}

/** Corte global: lo cobrado, la caja por moneda sin el fondo, lo que se entrega, parciales y salidas. */
export function buildDailyShiftTicketLines(detail: ShiftTicketDetail): string[] {
  const { cash_balance: cash, cash_drawer: drawer, closing_summary: closing, usd_exchange_rate: rate } = detail;
  const cashier = userName(detail.terminal_user);
  const lines = [
    ...heading(closing ? 'CORTE DEL DIA' : 'CORTE DEL DIA (ABIERTO)', detail),
    `!C!${formatCorteTime(detail.created_at)} a ${detail.closed_at ? formatCorteTime(detail.closed_at) : 'abierto'}`,
    ...(cashier ? wrapLines(`Caja: ${cashier}`).map((line) => `!C!${line}`) : []),
    '',
    ...collectedLines(detail),
    '',
    ...balanceLines('CAJA EN PESOS (SIN FONDO)', money, {
      collected: cash.collected_mxn, removed: cash.removed_mxn, outflow: cash.outflow_mxn, balance: cash.mxn,
    }),
    '',
    ...balanceLines('CAJA EN DOLARES (SIN FONDO)', usd, {
      collected: cash.collected_usd, removed: cash.removed_usd, outflow: cash.outflow_usd, balance: cash.usd,
    }),
  ];
  if (rate) lines.push('', row(`SALDO GLOBAL (TC ${rate}):`, money(cash.total_in_mxn)));
  if (closing) {
    // La diferencia es la del cierre. Hay cortes cuyo saldo de hoy ya no es el que se guardó al cerrar.
    const closedMxn = (Number(drawer.expected_cash_mxn) || 0) - detail.opening_fund.mxn;
    const closedUsd = (Number(drawer.expected_cash_usd) || 0) - detail.opening_fund.usd;
    if (Math.abs(closedMxn - cash.mxn) > 0.02 || Math.abs(closedUsd - cash.usd) > 0.02) {
      lines.push(row('Saldo al cerrar:', mixed(closedMxn, closedUsd)), '!N!(hoy el sistema calcula otro saldo)');
    }
    lines.push(
      '',
      '!CB!SE ENTREGA',
      ...cashByCurrencyLines(
        drawer.closing_denominations ?? [],
        { mxn: closing.delivered_mxn, usd: closing.delivered_usd, in_mxn: closing.delivered_in_mxn },
        rate,
      ),
      row('DIFERENCIA:', shiftDifferenceLabel(drawer.cash_difference_mxn, drawer.cash_difference_usd, rate)),
    );
  }
  lines.push(
    '',
    row('Fondo (se queda):', mixed(detail.opening_fund.mxn, detail.opening_fund.usd)),
    '',
    '!N!OTROS COBROS',
    row('Transferencia:', money(drawer.collected_transfer_mxn)),
    row('Tarjeta:', money(drawer.collected_card_mxn)),
    row('Cheque:', mixed(drawer.collected_check_mxn, drawer.collected_check_usd)),
    row('Credito:', money(drawer.collected_credit_mxn)),
  );
  if (detail.abonos_totals.total_mxn > 0) {
    lines.push(row('Abonos a credito (aparte):', money(detail.abonos_totals.total_mxn)));
    const { cash_mxn: cashMxn = 0, cash_usd: cashUsd = 0 } = detail.abonos_totals;
    if (cashMxn > 0 || cashUsd > 0) lines.push(row('  en efectivo:', cashMxn ? mixed(cashMxn, cashUsd) : usd(cashUsd)));
  }
  if (detail.partial_shifts.length) {
    lines.push('', '!N!CORTES PARCIALES');
    for (const partial of detail.partial_shifts) {
      lines.push(row(`#${partial.partial_number}  ${formatCorteTime(partial.created_at)}`, mixed(partial.total_mxn, partial.total_usd)));
    }
  }
  if (detail.outflows.length) {
    lines.push('', '!N!SALIDAS DE DINERO', ...outflowLines(detail.outflows));
  }
  if (detail.cancellations?.length) {
    lines.push('', '!N!CANCELACIONES');
    for (const item of detail.cancellations) {
      lines.push(row(`${item.folio || '-'} ${formatCorteTime(item.at)}`, money(item.amount_mxn)));
      if (item.resolved_by_name) lines.push(...wrapLines(`  Autorizo: ${item.resolved_by_name}`).map((line) => `!N!${line}`));
    }
  }
  lines.push(...dailySalesLines(detail));
  if (detail.abonos.length) {
    lines.push('', '!N!ABONOS A CREDITO (APARTE)', ...entryLines(detail.abonos));
  }
  return [...lines, ...SIGNATURES];
}

/** Corte parcial (retiro): lo que se retiró, sus billetes, la nota y las firmas. `null` si no existe. Las ventas salen en el global. */
export function buildPartialShiftTicketLines(detail: ShiftTicketDetail, partialNumber: number): string[] | null {
  const partial = detail.partial_shifts.find((item) => item.partial_number === partialNumber);
  if (!partial) return null;
  const cashier = userName(partial.performed_by_user) || userName(detail.terminal_user);
  const lines = [
    ...heading(`CORTE PARCIAL ${partial.partial_number}`, detail),
    `!C!${formatCorteTime(partial.created_at)}`,
    ...(cashier ? wrapLines(`Caja: ${cashier}`).map((line) => `!C!${line}`) : []),
    '',
    ...cashByCurrencyLines(
      partial.denominations ?? [],
      { mxn: partial.total_mxn, usd: partial.total_usd, in_mxn: partial.total_in_mxn },
      partial.usd_exchange_rate,
    ),
  ];
  if (partial.notes?.trim()) {
    lines.push('', ...wrapLines(`Nota: ${partial.notes.trim()}`).map((line) => `!N!${line}`));
  }
  return [...lines, ...SIGNATURES];
}
