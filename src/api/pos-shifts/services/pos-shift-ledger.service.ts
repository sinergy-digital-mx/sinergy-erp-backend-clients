import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PosCashOutflow } from '../../../entities/pos/pos-cash-outflow.entity';
import { advanceShiftAmountSplits } from '../utils/advance-payment-method.util';
import { roundPosMoney } from '../utils/cash-drawer';

/** Tipo de movimiento de la caja (en orden de hora). */
export type PosCashMovementKind = 'opening' | 'sale' | 'abono' | 'advance' | 'outflow' | 'partial' | 'closing' | 'cancellation';

export interface PosCashMovement {
  kind: PosCashMovementKind;
  at: Date;
  title: string;
  detail: string | null;
  folio: string | null;
  sales_order_id: string | null;
  customer_name: string | null;
  /** Efectivo: positivo entra, negativo sale. */
  cash_mxn: number;
  cash_usd: number;
  /** Lo que no es efectivo (transferencia, tarjeta, cheque, crédito): informativo. */
  other_mxn: number;
  method_label: string | null;
  /** Corte parcial al que pertenece (null = después del último parcial). */
  partial_number: number | null;
}

/** Orden (o abono / anticipo) que entró en un tramo del corte. */
export interface PosLedgerEntry {
  kind: 'sale' | 'abono' | 'advance';
  at: Date;
  folio: string | null;
  sales_order_id: string | null;
  customer_name: string | null;
  total_mxn: number;
  cash_mxn: number;
  cash_usd: number;
  other_mxn: number;
  method_label: string | null;
}

export interface PosLedgerOutflow {
  id: string;
  at: Date;
  currency: 'MXN' | 'USD';
  amount: number;
  reason: 'expense' | 'voucher';
  reason_label: string;
  comment: string | null;
  created_by: string;
  partial_number: number | null;
}

export interface PosLedgerSegment {
  /** null = lo que va entrando desde el último parcial (aún en caja). */
  partial_number: number | null;
  entries: PosLedgerEntry[];
  outflows: PosLedgerOutflow[];
  cash_in_mxn: number;
  cash_in_usd: number;
}

export interface PosLedgerCancellation {
  at: Date;
  folio: string | null;
  sales_order_id: string | null;
  amount_mxn: number;
  reason: string | null;
  requested_by_name: string | null;
  resolved_by_name: string | null;
}

export interface PosShiftLedger {
  movements: PosCashMovement[];
  segments: PosLedgerSegment[];
  abonos: PosLedgerEntry[];
  outflows: PosLedgerOutflow[];
  /** Ventas y anticipos cancelados durante el corte: informativos, no mueven el saldo. */
  cancellations: PosLedgerCancellation[];
  outflow_total_mxn: number;
  outflow_total_usd: number;
}

interface LedgerPartial {
  partial_number: number;
  created_at: Date;
  removed_total_mxn: number;
  removed_total_usd: number;
  notes: string | null;
  performed_by_name: string | null;
}

interface LedgerShift {
  id: string;
  opening_cash_mxn: number;
  opening_cash_usd: number;
  created_at: Date;
  closed_at: Date | null;
  closing_cash_mxn: number | null;
  closing_cash_usd: number | null;
}

const CUSTOMER_NAME_SQL = `COALESCE(NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''), NULLIF(c.company_name, ''), NULL)`;

const OUTFLOW_REASON_LABEL: Record<string, string> = { expense: 'Gasto', voucher: 'Vale' };

/**
 * Movimientos de la caja de un corte: apertura, cobros, abonos, anticipos, salidas de dinero,
 * cortes parciales y cierre. Cada entrada se asigna al parcial que la recogió por hora
 * (lo que entró después del parcial anterior y hasta este), así funciona también con cortes viejos.
 */
@Injectable()
export class PosShiftLedgerService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(PosCashOutflow)
    private readonly outflowRepo: Repository<PosCashOutflow>,
  ) {}

  async outflowTotals(dailyShiftId: string): Promise<{ mxn: number; usd: number }> {
    const row = await this.outflowRepo
      .createQueryBuilder('o')
      .select(`COALESCE(SUM(CASE WHEN o.currency = 'MXN' THEN o.amount ELSE 0 END), 0)`, 'mxn')
      .addSelect(`COALESCE(SUM(CASE WHEN o.currency = 'USD' THEN o.amount ELSE 0 END), 0)`, 'usd')
      .where('o.pos_daily_shift_id = :dailyShiftId', { dailyShiftId })
      .getRawOne<{ mxn: string; usd: string }>();
    return { mxn: roundPosMoney(Number(row?.mxn ?? 0)), usd: roundPosMoney(Number(row?.usd ?? 0)) };
  }

  async build(shift: LedgerShift, partials: LedgerPartial[]): Promise<PosShiftLedger> {
    const ordered = [...partials].sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
    const partialFor = (at: Date): number | null => {
      const time = +new Date(at);
      const match = ordered.find((partial) => +new Date(partial.created_at) >= time);
      return match ? match.partial_number : null;
    };

    const [sales, abonos, advances, outflowRows, cancellations] = await Promise.all([
      this.loadSales(shift.id),
      this.loadAbonos(shift.id),
      this.loadAdvances(shift.id),
      this.outflowRepo.find({ where: { pos_daily_shift_id: shift.id }, order: { created_at: 'ASC' } }),
      this.loadCancellations(shift.id),
    ]);

    const outflows: PosLedgerOutflow[] = outflowRows.map((row) => ({
      id: row.id,
      at: row.created_at,
      currency: row.currency === 'USD' ? 'USD' : 'MXN',
      amount: roundPosMoney(Number(row.amount)),
      reason: row.reason,
      reason_label: OUTFLOW_REASON_LABEL[row.reason] ?? row.reason,
      comment: row.comment,
      created_by: row.created_by,
      partial_number: partialFor(row.created_at),
    }));

    // Tramos: uno por parcial y el último (lo que sigue en caja).
    const segments: PosLedgerSegment[] = [
      ...ordered.map((partial) => ({ partial_number: partial.partial_number as number | null })),
      { partial_number: null },
    ].map((segment) => ({ ...segment, entries: [], outflows: [], cash_in_mxn: 0, cash_in_usd: 0 }));
    const segmentOf = (partialNumber: number | null) =>
      segments.find((segment) => segment.partial_number === partialNumber)!;

    // Los abonos a crédito van aparte (no son dinero del corte): no entran a tramos ni movimientos.
    const entries = [...sales, ...advances].sort((a, b) => +new Date(a.at) - +new Date(b.at));
    for (const entry of entries) {
      const segment = segmentOf(partialFor(entry.at));
      segment.entries.push(entry);
      segment.cash_in_mxn = roundPosMoney(segment.cash_in_mxn + entry.cash_mxn);
      segment.cash_in_usd = roundPosMoney(segment.cash_in_usd + entry.cash_usd);
    }
    for (const outflow of outflows) segmentOf(outflow.partial_number).outflows.push(outflow);

    const movements: PosCashMovement[] = [];
    movements.push({
      kind: 'opening',
      at: shift.created_at,
      title: 'Apertura · fondo de caja',
      detail: 'No cuenta para el saldo',
      folio: null,
      sales_order_id: null,
      customer_name: null,
      cash_mxn: roundPosMoney(Number(shift.opening_cash_mxn)),
      cash_usd: roundPosMoney(Number(shift.opening_cash_usd)),
      other_mxn: 0,
      method_label: null,
      partial_number: null,
    });
    for (const entry of entries) {
      movements.push({
        kind: entry.kind,
        at: entry.at,
        title: entry.kind === 'sale' ? 'Cobro' : entry.kind === 'abono' ? 'Abono a crédito' : 'Anticipo',
        detail: entry.method_label,
        folio: entry.folio,
        sales_order_id: entry.sales_order_id,
        customer_name: entry.customer_name,
        cash_mxn: entry.cash_mxn,
        cash_usd: entry.cash_usd,
        other_mxn: entry.other_mxn,
        method_label: entry.method_label,
        partial_number: partialFor(entry.at),
      });
    }
    for (const outflow of outflows) {
      movements.push({
        kind: 'outflow',
        at: outflow.at,
        title: `Salida · ${outflow.reason_label}`,
        detail: outflow.comment,
        folio: null,
        sales_order_id: null,
        customer_name: null,
        cash_mxn: outflow.currency === 'MXN' ? -outflow.amount : 0,
        cash_usd: outflow.currency === 'USD' ? -outflow.amount : 0,
        other_mxn: 0,
        method_label: outflow.currency === 'USD' ? 'Efectivo USD' : 'Efectivo',
        partial_number: outflow.partial_number,
      });
    }
    for (const partial of ordered) {
      movements.push({
        kind: 'partial',
        at: partial.created_at,
        title: `Corte parcial #${partial.partial_number}`,
        detail: [partial.performed_by_name, partial.notes].filter(Boolean).join(' · ') || null,
        folio: null,
        sales_order_id: null,
        customer_name: null,
        cash_mxn: -roundPosMoney(partial.removed_total_mxn),
        cash_usd: -roundPosMoney(partial.removed_total_usd),
        other_mxn: 0,
        method_label: null,
        partial_number: partial.partial_number,
      });
    }
    for (const item of cancellations) {
      movements.push({
        kind: 'cancellation',
        at: item.at,
        title: 'Cancelación',
        detail: [
          `Autorizó ${item.resolved_by_name ?? '—'}`,
          item.requested_by_name && item.requested_by_name !== item.resolved_by_name ? `pidió ${item.requested_by_name}` : null,
          item.reason,
        ].filter(Boolean).join(' · '),
        folio: item.folio,
        sales_order_id: item.sales_order_id,
        customer_name: null,
        cash_mxn: 0,
        cash_usd: 0,
        other_mxn: 0,
        method_label: null,
        partial_number: partialFor(item.at),
      });
    }
    if (shift.closed_at) {
      movements.push({
        kind: 'closing',
        at: shift.closed_at,
        title: 'Cierre · efectivo entregado',
        detail: 'Sin el fondo, que se queda en caja',
        folio: null,
        sales_order_id: null,
        customer_name: null,
        cash_mxn: roundPosMoney(Number(shift.closing_cash_mxn ?? 0) - Number(shift.opening_cash_mxn)),
        cash_usd: roundPosMoney(Number(shift.closing_cash_usd ?? 0) - Number(shift.opening_cash_usd)),
        other_mxn: 0,
        method_label: null,
        partial_number: null,
      });
    }
    movements.sort((a, b) => +new Date(a.at) - +new Date(b.at));

    const outflowTotal = (currency: 'MXN' | 'USD') =>
      roundPosMoney(outflows.filter((o) => o.currency === currency).reduce((sum, o) => sum + o.amount, 0));

    return {
      movements,
      segments,
      abonos: abonos,
      outflows,
      cancellations,
      outflow_total_mxn: outflowTotal('MXN'),
      outflow_total_usd: outflowTotal('USD'),
    };
  }

  private async loadCancellations(dailyShiftId: string): Promise<PosLedgerCancellation[]> {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT r.resolved_at, r.folio, r.sales_order_id, r.amount, r.reason,
              NULLIF(TRIM(CONCAT_WS(' ', a.first_name, a.last_name)), '') AS requested_by_name,
              NULLIF(TRIM(CONCAT_WS(' ', b.first_name, b.last_name)), '') AS resolved_by_name
         FROM pos_cancellation_requests r
         LEFT JOIN users a ON a.id = r.requested_by
         LEFT JOIN users b ON b.id = r.resolved_by
        WHERE r.pos_daily_shift_id = ? AND r.status = 'approved'
        ORDER BY r.resolved_at ASC`,
      [dailyShiftId],
    );
    return rows.map((row) => ({
      at: row.resolved_at as Date,
      folio: (row.folio as string) ?? null,
      sales_order_id: (row.sales_order_id as string) ?? null,
      amount_mxn: roundPosMoney(Number(row.amount ?? 0)),
      reason: (row.reason as string) ?? null,
      requested_by_name: (row.requested_by_name as string) ?? null,
      resolved_by_name: (row.resolved_by_name as string) ?? null,
    }));
  }

  private async loadSales(dailyShiftId: string): Promise<PosLedgerEntry[]> {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT pc.created_at, so.id AS sales_order_id, so.folio, ${CUSTOMER_NAME_SQL} AS customer_name,
              pc.order_total_mxn,
              CASE WHEN pc.received_cash_mxn = 0 AND pc.change_cash_mxn = 0 THEN pc.amount_cash_mxn
                   ELSE pc.received_cash_mxn - pc.change_cash_mxn END AS cash_mxn,
              CASE WHEN pc.received_cash_usd = 0 AND pc.change_cash_usd = 0 THEN pc.amount_cash_usd
                   ELSE pc.received_cash_usd - pc.change_cash_usd END AS cash_usd,
              pc.amount_transfer_mxn, pc.amount_card_mxn, pc.amount_check_mxn, pc.amount_check_usd, pc.amount_credit_mxn
         FROM pos_sale_collections pc
         JOIN inv_s_sales_orders so ON so.id = pc.sales_order_id
         LEFT JOIN customers c ON c.id = pc.customer_id
        WHERE pc.pos_daily_shift_id = ?
        ORDER BY pc.created_at ASC`,
      [dailyShiftId],
    );
    return rows.map((row) => {
      const transfer = Number(row.amount_transfer_mxn ?? 0);
      const card = Number(row.amount_card_mxn ?? 0);
      const check = Number(row.amount_check_mxn ?? 0);
      const checkUsd = Number(row.amount_check_usd ?? 0);
      const credit = Number(row.amount_credit_mxn ?? 0);
      const cashMxn = roundPosMoney(Number(row.cash_mxn ?? 0));
      const cashUsd = roundPosMoney(Number(row.cash_usd ?? 0));
      return {
        kind: 'sale' as const,
        at: row.created_at as Date,
        folio: (row.folio as string) ?? null,
        sales_order_id: (row.sales_order_id as string) ?? null,
        customer_name: (row.customer_name as string) ?? null,
        total_mxn: roundPosMoney(Number(row.order_total_mxn ?? 0)),
        cash_mxn: cashMxn,
        cash_usd: cashUsd,
        other_mxn: roundPosMoney(transfer + card + check + credit),
        method_label: methodLabel({ cashMxn, cashUsd, transfer, card, check: check + checkUsd, credit }),
      };
    });
  }

  private async loadAbonos(dailyShiftId: string): Promise<PosLedgerEntry[]> {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT a.created_at, so.id AS sales_order_id, so.folio, ${CUSTOMER_NAME_SQL} AS customer_name,
              a.amount_mxn, a.amount_cash_mxn, a.amount_transfer_mxn, a.amount_card_mxn, a.amount_check_mxn,
              a.received_currency, a.received_amount
         FROM pos_shift_abonos a
         JOIN inv_s_sales_orders so ON so.id = a.sales_order_id
         LEFT JOIN customers c ON c.id = so.customer_id
        WHERE a.pos_daily_shift_id = ?
        ORDER BY a.created_at ASC`,
      [dailyShiftId],
    );
    return rows.map((row) => {
      const inUsd = row.received_currency === 'USD';
      const cash = roundPosMoney(Number(row.amount_cash_mxn ?? 0));
      const cashMxn = inUsd ? 0 : cash;
      const cashUsd = inUsd && cash > 0 ? roundPosMoney(Number(row.received_amount ?? 0)) : 0;
      const transfer = Number(row.amount_transfer_mxn ?? 0);
      const card = Number(row.amount_card_mxn ?? 0);
      const check = Number(row.amount_check_mxn ?? 0);
      return {
        kind: 'abono' as const,
        at: row.created_at as Date,
        folio: (row.folio as string) ?? null,
        sales_order_id: (row.sales_order_id as string) ?? null,
        customer_name: (row.customer_name as string) ?? null,
        total_mxn: roundPosMoney(Number(row.amount_mxn ?? 0)),
        cash_mxn: cashMxn,
        cash_usd: cashUsd,
        other_mxn: roundPosMoney(transfer + card + check),
        method_label: methodLabel({ cashMxn, cashUsd, transfer, card, check, credit: 0 }),
      };
    });
  }

  private async loadAdvances(dailyShiftId: string): Promise<PosLedgerEntry[]> {
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT ap.created_at, ap.payment_method, ap.amount_mxn, ap.amount_cash_mxn, ap.amount_transfer_mxn,
              ap.amount_card_mxn, ap.amount_check_mxn, so.id AS sales_order_id,
              COALESCE(so.folio, q.folio) AS folio,
              ${CUSTOMER_NAME_SQL} AS customer_name
         FROM advance_shift_payments ap
         LEFT JOIN inv_s_sales_orders so ON so.id = ap.sales_order_id
         LEFT JOIN inv_s_quotations q ON q.id = ap.quotation_id
         LEFT JOIN customers c ON c.id = COALESCE(so.customer_id, q.customer_id)
        WHERE ap.pos_daily_shift_id = ? AND ap.voided_at IS NULL
        ORDER BY ap.created_at ASC`,
      [dailyShiftId],
    );
    return rows.map((row) => {
      const splits = advanceShiftAmountSplits(String(row.payment_method), Number(row.amount_mxn ?? 0), {
        cashMxn: Number(row.amount_cash_mxn ?? 0),
        transferMxn: Number(row.amount_transfer_mxn ?? 0),
        cardMxn: Number(row.amount_card_mxn ?? 0),
        checkMxn: Number(row.amount_check_mxn ?? 0),
      });
      return {
        kind: 'advance' as const,
        at: row.created_at as Date,
        folio: (row.folio as string) ?? null,
        sales_order_id: (row.sales_order_id as string) ?? null,
        customer_name: (row.customer_name as string) ?? null,
        total_mxn: roundPosMoney(Number(row.amount_mxn ?? 0)),
        cash_mxn: roundPosMoney(splits.cashMxn),
        cash_usd: 0,
        other_mxn: roundPosMoney(splits.transferMxn + splits.cardMxn + splits.checkMxn),
        method_label: methodLabel({
          cashMxn: splits.cashMxn,
          cashUsd: 0,
          transfer: splits.transferMxn,
          card: splits.cardMxn,
          check: splits.checkMxn,
          credit: 0,
        }),
      };
    });
  }
}

function methodLabel(parts: {
  cashMxn: number;
  cashUsd: number;
  transfer: number;
  card: number;
  check: number;
  credit: number;
}): string | null {
  const labels: string[] = [];
  if (Math.abs(parts.cashMxn) > 0.004) labels.push('Efectivo');
  if (Math.abs(parts.cashUsd) > 0.004) labels.push('USD');
  if (parts.transfer > 0.004) labels.push('Transferencia');
  if (parts.card > 0.004) labels.push('Tarjeta');
  if (parts.check > 0.004) labels.push('Cheque');
  if (parts.credit > 0.004) labels.push('Crédito');
  return labels.length ? labels.join(' + ') : null;
}
