import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AverageCostReportService } from '../../accounting/services/average-cost-report.service';
import { formatSalesCustomerName, rateOnOrBefore } from '../../accounting/utils/average-cost-report.util';
import { posCalendarDateSql } from '../../pos-shifts/utils/unclosed-shift-alert';
import {
  purchaseOrderHasPersistedRealCost,
  resolvePurchaseOrderPayableTotal,
} from '../../purchase-orders/utils/purchase-order-payable-total.util';
import type { LedgerRuleKey } from '../general-ledger.constants';
import {
  addDays,
  advancePostings,
  collectionPostings,
  costPostings,
  creditNotePostings,
  MethodAmounts,
  outflowPostings,
  paidTaxDetail,
  purchasePostings,
  RateBase,
  round2,
  salePostings,
  SourceDocument,
  vendorPaymentPostings,
} from '../utils/ledger-postings.util';

export interface SourceScope {
  tenantId: string;
  fiscalId: string;
  from: string;
  to: string;
  costMethod: 'purchases' | 'inventory';
}

/** Documento que no se puede contabilizar todavía y por qué. */
export interface SourceIssue {
  rule: LedgerRuleKey;
  folio: string;
  date: string;
  reason: string;
}

export interface SourceResult {
  documents: SourceDocument[];
  issues: SourceIssue[];
}

type Row = Record<string, any>;

const num = (value: unknown): number => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};
const isUsd = (currency: unknown): boolean => String(currency ?? '').trim().toUpperCase() === 'USD';

// Mismas ventas que el reporte a costo promedio: cobradas o a crédito, sin las que siguen en caja.
const COUNTED_SALE = `
  so.general_status <> 'Cancelada'
  AND (so.payment_status = 'Pagado' OR so.is_credit = 1)
  AND NOT (COALESCE(so.pos_stage, '') IN ('caja', 'ventas') AND so.payment_status = 'Pendiente' AND so.is_credit = 0)`;

const CUSTOMER_COLUMNS = `
  so.customer_id, so.walk_in_name, so.fiscal_razon_social AS order_fiscal, c.fiscal_razon_social AS customer_fiscal,
  c.company_name, c.name AS customer_name, c.lastname AS customer_lastname, c.fiscal_rfc`;

/** Lee ventas, cobros, compras y pagos de una razón social y los traduce a cargos y abonos. */
@Injectable()
export class LedgerSourceService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly costReport: AverageCostReportService,
  ) {}

  async load(rule: LedgerRuleKey, scope: SourceScope): Promise<SourceResult> {
    const result: SourceResult = { documents: [], issues: [] };
    const rates = await this.exchangeRates(scope);
    switch (rule) {
      case 'sales':
        await this.sales(scope, rates, result);
        break;
      case 'credit_notes':
        await this.creditNotes(scope, rates, result);
        break;
      case 'cost_of_sales':
        if (scope.costMethod === 'inventory') await this.costOfSales(scope, result);
        break;
      case 'purchases':
        await this.purchases(scope, rates, result);
        break;
      case 'collections':
        await this.collections(scope, rates, result);
        await this.advances(scope, result);
        break;
      case 'vendor_payments':
        await this.vendorPayments(scope, rates, result);
        break;
      case 'cash_outflows':
        await this.cashOutflows(scope, rates, result);
        break;
    }
    return result;
  }

  private async sales(scope: SourceScope, rates: RateFinder, out: SourceResult): Promise<void> {
    const orders = await this.countedSales(scope);
    const [bases, invoices] = await Promise.all([
      this.rateBases(
        orders.map((order) => order.id),
        `SELECT sales_order_id AS owner, iva_percentage AS rate,
                SUM(GREATEST(unit_price - COALESCE(discount_unit, 0), 0) * quantity) AS base
         FROM inv_s_sales_order_details WHERE sales_order_id IN (?) GROUP BY sales_order_id, iva_percentage`,
      ),
      this.invoices(orders.map((order) => order.id)),
    ]);
    for (const order of orders) {
      const rate = this.rateFor(order, order.date, rates, 'sales', out);
      if (!rate) continue;
      const total = round2(num(order.total) * rate);
      const vat = round2(num(order.iva_total) * rate);
      const invoice = invoices.get(order.id);
      out.documents.push({
        rule: 'sales',
        source_type: 'sales_order',
        source_id: order.id,
        date: order.date,
        folio: order.folio,
        invoice_folio: invoice?.folio ?? null,
        uuid: invoice?.uuid ?? null,
        ...this.customer(order),
        billing_branch_id: order.billing_branch_id,
        total,
        postings: salePostings({
          total,
          vat,
          ieps: num(order.ieps_total) * rate,
          rates: vat ? (bases.get(order.id) ?? []) : [],
        }),
      });
    }
  }

  private async costOfSales(scope: SourceScope, out: SourceResult): Promise<void> {
    const orders = await this.countedSales(scope);
    const costs = await this.costReport.loadSaleCosts(scope.tenantId, orders.map((order) => order.id));
    for (const order of orders) {
      const cost = round2(costs.get(order.id) ?? 0);
      if (!cost) {
        out.issues.push({ rule: 'cost_of_sales', folio: order.folio, date: order.date, reason: 'La venta no tiene costo' });
        continue;
      }
      out.documents.push({
        rule: 'cost_of_sales',
        source_type: 'order_cost',
        source_id: order.id,
        date: order.date,
        folio: order.folio,
        ...this.customer(order),
        billing_branch_id: order.billing_branch_id,
        total: cost,
        postings: costPostings(cost),
      });
    }
  }

  private async creditNotes(scope: SourceScope, rates: RateFinder, out: SourceResult): Promise<void> {
    const date = posCalendarDateSql('COALESCE(ei.stamped_at, ei.created_at)');
    const rows = await this.query(
      `SELECT ei.id, ei.uuid, CONCAT(COALESCE(ei.series, ''), COALESCE(ei.folio, '')) AS invoice_folio,
              ei.subtotal, ei.total, ei.currency, so.exchange_rate, so.folio, so.billing_branch_id,
              ${date} AS date, ${CUSTOMER_COLUMNS}
       FROM electronic_invoices ei
       JOIN inv_s_sales_orders so ON so.id = ei.source_id AND so.tenant_id = ei.tenant_id
       LEFT JOIN customers c ON c.id = so.customer_id
       WHERE ei.tenant_id = ? AND ei.fiscal_configuration_id = ? AND ei.source_module = 'sales_orders'
         AND ei.tipo_comprobante = 'E' AND ei.invoice_role = 'credit_note' AND ei.stamp_status = 'stamped'
         AND ${date} BETWEEN ? AND ?`,
      scope,
    );
    for (const row of rows) {
      const rate = this.rateFor(row, row.date, rates, 'credit_notes', out);
      if (!rate) continue;
      const total = round2(num(row.total) * rate);
      out.documents.push({
        rule: 'credit_notes',
        source_type: 'credit_note',
        source_id: row.id,
        date: row.date,
        folio: row.folio,
        invoice_folio: row.invoice_folio || null,
        uuid: row.uuid,
        ...this.customer(row),
        billing_branch_id: row.billing_branch_id,
        total,
        postings: creditNotePostings({ total, subtotal: num(row.subtotal) * rate }),
      });
    }
  }

  private async purchases(scope: SourceScope, rates: RateFinder, out: SourceResult): Promise<void> {
    // La fecha es la de recepción: cuando la mercancía entró al almacén.
    const rows = await this.query(
      `SELECT * FROM (
         SELECT po.*, v.credit_days, ${VENDOR_COLUMNS},
                COALESCE(
                  (SELECT ${posCalendarDateSql('MIN(b.created_at)')} FROM inv_s_batches b WHERE b.purchase_order_batch_id = po.id),
                  ${posCalendarDateSql('po.created_at')}) AS date
         FROM inv_s_purchase_order_batch po
         LEFT JOIN vendors v ON v.id = po.vendor_id
         WHERE po.tenant_id = ? AND po.fiscal_configuration_id = ? AND po.general_status = 'Recibida'
       ) received WHERE date BETWEEN ? AND ?`,
      scope,
    );
    const bases = await this.purchaseBases(rows.map((row) => row.id));
    for (const row of rows) {
      const purchase = this.purchaseAmounts(row, rates);
      if (!purchase) {
        out.issues.push({ rule: 'purchases', folio: row.folio, date: row.date, reason: NO_RATE });
        continue;
      }
      if (!purchase.total) {
        out.issues.push({ rule: 'purchases', folio: row.folio, date: row.date, reason: 'La compra se recibió en ceros' });
        continue;
      }
      const total = round2(purchase.total * purchase.rate);
      const vat = purchase.vat * purchase.rate;
      out.documents.push({
        rule: 'purchases',
        source_type: 'purchase_order',
        source_id: row.id,
        date: row.date,
        due_date: addDays(row.date, num(row.credit_days)),
        folio: row.folio,
        invoice_folio: row.vendor_invoice_number || null,
        ...this.vendor(row),
        billing_branch_id: row.billing_branch_id,
        total,
        postings: purchasePostings({
          total,
          vat,
          ieps: purchase.ieps * purchase.rate,
          rates: vat ? (bases.get(row.id) ?? []) : [],
          import_costs: Math.max(0, num(row.landed_extras_mxn) - num(row.landed_invoice_extras_mxn)),
          to_inventory: scope.costMethod === 'inventory',
        }),
      });
    }
  }

  private async collections(scope: SourceScope, rates: RateFinder, out: SourceResult): Promise<void> {
    const rows = await this.query(
      `SELECT p.id, p.payment_date AS date, p.amount, p.payment_method, p.source,
              so.folio, so.currency, so.exchange_rate, so.total, so.iva_total, so.ieps_total, so.general_status,
              so.id AS order_id, so.billing_branch_id, ${CUSTOMER_COLUMNS}
       FROM inv_s_sales_order_payments p
       JOIN inv_s_sales_orders so ON so.id = p.sales_order_id
       LEFT JOIN customers c ON c.id = so.customer_id
       WHERE p.tenant_id = ? AND so.fiscal_configuration_id = ? AND p.payment_date BETWEEN ? AND ?
         AND p.payment_method <> 'credit'`,
      scope,
    );
    const invoices = await this.invoices(rows.map((row) => row.order_id));
    for (const row of rows) {
      if (row.general_status === 'Cancelada') {
        out.issues.push({ rule: 'collections', folio: row.folio, date: row.date, reason: 'Es el cobro de una orden cancelada' });
        continue;
      }
      // El importe está en la moneda de la orden, aunque el renglón diga MXN.
      const rate = this.rateFor(row, row.date, rates, 'collections', out);
      if (!rate) continue;
      const amount = round2(num(row.amount) * rate);
      const invoice = invoices.get(row.order_id);
      out.documents.push({
        rule: 'collections',
        source_type: 'order_payment',
        source_id: row.id,
        date: row.date,
        folio: row.folio,
        invoice_folio: invoice?.folio ?? null,
        uuid: invoice?.uuid ?? null,
        ...this.customer(row),
        billing_branch_id: row.billing_branch_id,
        total: amount,
        postings: collectionPostings({
          amount,
          methods: row.source === 'advance' ? null : single(methodOf(row.payment_method), amount),
          order_total: num(row.total) * rate,
          vat: num(row.iva_total) * rate,
          ieps: num(row.ieps_total) * rate,
        }),
      });
    }
  }

  /** Anticipos cobrados en caja: quedan como pasivo hasta que se aplican a la orden. */
  private async advances(scope: SourceScope, out: SourceResult): Promise<void> {
    const date = posCalendarDateSql('a.created_at');
    const rows = await this.query(
      `SELECT a.id, ${date} AS date, a.amount_mxn, a.amount_cash_mxn, a.amount_transfer_mxn, a.amount_card_mxn,
              a.amount_check_mxn, a.payment_method, a.document_folio AS folio, ei.uuid,
              CONCAT(COALESCE(ei.series, ''), COALESCE(ei.folio, '')) AS invoice_folio,
              COALESCE(so.billing_branch_id, q.billing_branch_id) AS billing_branch_id,
              COALESCE(so.customer_id, q.customer_id) AS customer_id, so.walk_in_name,
              so.fiscal_razon_social AS order_fiscal, c.fiscal_razon_social AS customer_fiscal, c.company_name,
              c.name AS customer_name, c.lastname AS customer_lastname, c.fiscal_rfc
       FROM advance_shift_payments a
       LEFT JOIN inv_s_quotations q ON q.id = a.quotation_id
       LEFT JOIN inv_s_sales_orders so ON so.id = a.sales_order_id
       LEFT JOIN electronic_invoices ei ON ei.id = a.electronic_invoice_id
       LEFT JOIN customers c ON c.id = COALESCE(so.customer_id, q.customer_id)
       WHERE a.tenant_id = ? AND COALESCE(so.fiscal_configuration_id, q.fiscal_configuration_id) = ?
         AND a.voided_at IS NULL AND ${date} BETWEEN ? AND ?`,
      scope,
    );
    for (const row of rows) {
      const amount = round2(num(row.amount_mxn));
      const parts: MethodAmounts = {
        cash: num(row.amount_cash_mxn),
        transfer: num(row.amount_transfer_mxn),
        card: num(row.amount_card_mxn),
        check: num(row.amount_check_mxn),
      };
      const split = round2(parts.cash + parts.transfer + parts.card + parts.check);
      out.documents.push({
        rule: 'collections',
        source_type: 'advance',
        source_id: row.id,
        date: row.date,
        folio: row.folio || 'Anticipo',
        invoice_folio: row.invoice_folio || null,
        uuid: row.uuid,
        ...this.customer(row),
        billing_branch_id: row.billing_branch_id,
        total: amount,
        postings: advancePostings(amount, split === amount ? parts : single(methodOf(row.payment_method), amount)),
      });
    }
  }

  private async vendorPayments(scope: SourceScope, rates: RateFinder, out: SourceResult): Promise<void> {
    const rows = await this.query(
      `SELECT p.id AS payment_id, p.payment_date AS date, p.amount AS paid_amount, p.currency AS paid_currency,
              p.payment_method, p.reference_number, po.*, ${VENDOR_COLUMNS}
       FROM inv_s_purchase_order_payments p
       JOIN inv_s_purchase_order_batch po ON po.id = p.purchase_order_batch_id
       LEFT JOIN vendors v ON v.id = po.vendor_id
       WHERE p.tenant_id = ? AND po.fiscal_configuration_id = ? AND p.payment_date BETWEEN ? AND ?
         AND po.general_status <> 'Cancelada'`,
      scope,
    );
    const bases = await this.purchaseBases(rows.map((row) => row.id));
    for (const row of rows) {
      const usdOrder = isUsd(row.payment_currency);
      const usdPaid = isUsd(row.paid_currency);
      const dayRate = usdOrder || usdPaid ? rates(row.date) : 1;
      const purchase = this.purchaseAmounts(row, rates);
      if (!dayRate || !purchase) {
        out.issues.push({ rule: 'vendor_payments', folio: row.folio, date: row.date, reason: NO_RATE });
        continue;
      }
      // Lo pagado, en la moneda de la compra.
      const paidMxn = num(row.paid_amount) * (usdPaid ? dayRate : 1);
      const paymentRate = usdOrder ? dayRate : 1;
      const amount = paidMxn / paymentRate;
      // Sin recibir la compra todavía no hay pasivo: es un anticipo, sin diferencia cambiaria ni IVA.
      const owed = row.general_status === 'Recibida' && purchase.total > 0;
      out.documents.push({
        rule: 'vendor_payments',
        source_type: 'vendor_payment',
        source_id: row.payment_id,
        date: row.date,
        payment_key: [row.vendor_id, row.payment_method ?? '', row.reference_number ?? ''].join('|'),
        folio: row.folio,
        invoice_folio: row.vendor_invoice_number || null,
        ...this.vendor(row),
        billing_branch_id: row.billing_branch_id,
        total: round2(paidMxn),
        postings: vendorPaymentPostings({
          amount,
          purchase_rate: owed ? purchase.rate : paymentRate,
          payment_rate: paymentRate,
          method: methodOf(row.payment_method),
          order_total: owed ? purchase.total : 0,
          vat: purchase.vat,
          ieps: purchase.ieps,
        }),
        // Un anticipo todavía no se reporta: no hay compra recibida ni IVA acreditable.
        tax_detail: owed
          ? paidTaxDetail({
              amount,
              order_total: purchase.total,
              vat: purchase.vat,
              ieps: purchase.ieps,
              rate: purchase.rate,
              rates: bases.get(row.id) ?? [],
              foreign: row.vendor_type === 'INTERNATIONAL',
            })
          : undefined,
      });
    }
  }

  private async cashOutflows(scope: SourceScope, rates: RateFinder, out: SourceResult): Promise<void> {
    const rows = await this.query(
      `SELECT o.id, s.shift_date AS date, o.amount, o.currency, o.reason, o.comment, s.billing_branch_id, b.code
       FROM pos_cash_outflows o
       JOIN pos_daily_shifts s ON s.id = o.pos_daily_shift_id
       JOIN billing_branches b ON b.id = s.billing_branch_id
       WHERE o.tenant_id = ? AND b.fiscal_configuration_id = ? AND s.shift_date BETWEEN ? AND ?`,
      scope,
    );
    for (const row of rows) {
      const rate = isUsd(row.currency) ? rates(row.date) : 1;
      const voucher = row.reason === 'voucher';
      if (!rate) {
        out.issues.push({ rule: 'cash_outflows', folio: row.code, date: row.date, reason: NO_RATE });
        continue;
      }
      const total = round2(num(row.amount) * rate);
      out.documents.push({
        rule: 'cash_outflows',
        source_type: 'cash_outflow',
        source_id: row.id,
        date: row.date,
        folio: `${voucher ? 'Vale' : 'Gasto'} ${row.code}`,
        name: (row.comment?.trim() || (voucher ? 'Vale de caja' : 'Gasto de caja')).toUpperCase(),
        party: null,
        billing_branch_id: row.billing_branch_id,
        total,
        postings: outflowPostings(total, voucher),
      });
    }
  }

  private countedSales(scope: SourceScope): Promise<Row[]> {
    const date = posCalendarDateSql('so.created_at');
    return this.query(
      `SELECT so.id, so.folio, so.total, so.iva_total, so.ieps_total, so.currency, so.exchange_rate,
              so.billing_branch_id, ${date} AS date, ${CUSTOMER_COLUMNS}
       FROM inv_s_sales_orders so
       LEFT JOIN customers c ON c.id = so.customer_id
       WHERE so.tenant_id = ? AND so.fiscal_configuration_id = ? AND ${date} BETWEEN ? AND ? AND ${COUNTED_SALE}`,
      scope,
    );
  }

  /** Importes de la compra en su moneda y su tipo de cambio. null = falta el tipo de cambio. */
  private purchaseAmounts(
    row: Row,
    rates: RateFinder,
  ): { total: number; vat: number; ieps: number; rate: number } | null {
    const received = row.general_status === 'Recibida' && num(row.received_total) > 0;
    const orderedOn = String(row.created_at).slice(0, 10);
    const rate = isUsd(row.payment_currency) ? num(row.customs_exchange_rate) || rates(orderedOn) : 1;
    if (!rate) return null;
    // En importaciones el proveedor no cobra IVA: se paga en el pedimento.
    const imported = purchaseOrderHasPersistedRealCost(row);
    return {
      total: resolvePurchaseOrderPayableTotal(row),
      vat: imported ? 0 : num(received ? row.received_iva_total : row.requested_iva_total),
      ieps: imported ? 0 : num(received ? row.received_ieps_total : row.requested_ieps_total),
      rate,
    };
  }

  private rateFor(row: Row, date: string, rates: RateFinder, rule: LedgerRuleKey, out: SourceResult): number {
    if (!isUsd(row.currency)) return 1;
    const rate = num(row.exchange_rate) || rates(date);
    if (!rate) out.issues.push({ rule, folio: row.folio, date, reason: NO_RATE });
    return rate;
  }

  private customer(row: Row): Pick<SourceDocument, 'name' | 'party' | 'rfc'> {
    const name = formatSalesCustomerName({ ...row, name: row.customer_name, lastname: row.customer_lastname });
    // La subcuenta es del cliente registrado, no del nombre de mostrador que trae la orden.
    const account = formatSalesCustomerName({
      customer_fiscal: row.customer_fiscal,
      company_name: row.company_name,
      name: row.customer_name,
      lastname: row.customer_lastname,
    });
    return {
      name,
      rfc: row.fiscal_rfc || null,
      party: row.customer_id ? { type: 'customer', id: String(row.customer_id), name: account } : null,
    };
  }

  private vendor(row: Row): Pick<SourceDocument, 'name' | 'party' | 'rfc'> {
    const name = String(row.vendor_name || 'PROVEEDOR SIN NOMBRE').trim().toUpperCase();
    return {
      name,
      rfc: row.vendor_rfc || null,
      party: row.vendor_id ? { type: 'vendor', id: row.vendor_id, name } : null,
    };
  }

  private async invoices(orderIds: string[]): Promise<Map<string, { folio: string; uuid: string }>> {
    const map = new Map<string, { folio: string; uuid: string }>();
    if (!orderIds.length) return map;
    const rows: Row[] = await this.dataSource.query(
      `SELECT source_id, uuid, CONCAT(COALESCE(series, ''), COALESCE(folio, '')) AS folio, stamped_at
       FROM electronic_invoices
       WHERE source_module = 'sales_orders' AND source_id IN (?) AND tipo_comprobante = 'I'
         AND invoice_role IN ('standard', 'merchandise') AND stamp_status = 'stamped'
       UNION
       SELECT eio.sales_order_id, ei.uuid, CONCAT(COALESCE(ei.series, ''), COALESCE(ei.folio, '')), ei.stamped_at
       FROM electronic_invoice_orders eio
       JOIN electronic_invoices ei ON ei.id = eio.electronic_invoice_id AND ei.stamp_status = 'stamped'
       WHERE eio.sales_order_id IN (?)
       ORDER BY stamped_at`,
      [orderIds, orderIds],
    );
    for (const row of rows) map.set(row.source_id, { folio: row.folio, uuid: row.uuid });
    return map;
  }

  /** Lo recibido de cada compra por tasa de IVA. */
  private purchaseBases(ids: string[]): Promise<Map<string, RateBase[]>> {
    return this.rateBases(
      ids,
      `SELECT purchase_order_batch_id AS owner,
              COALESCE(received_original_iva_percentage, iva_percentage) AS rate,
              SUM(COALESCE(received_line_subtotal, line_subtotal, 0)) AS base
       FROM inv_s_purchase_order_batch_detail WHERE purchase_order_batch_id IN (?)
       GROUP BY purchase_order_batch_id, COALESCE(received_original_iva_percentage, iva_percentage)`,
    );
  }

  private async rateBases(ids: string[], sql: string): Promise<Map<string, RateBase[]>> {
    const map = new Map<string, RateBase[]>();
    if (!ids.length) return map;
    const rows: Row[] = await this.dataSource.query(sql, [ids]);
    for (const row of rows) {
      const list = map.get(row.owner) ?? [];
      list.push({ rate: num(row.rate), base: num(row.base) });
      map.set(row.owner, list);
    }
    return map;
  }

  private async exchangeRates(scope: SourceScope): Promise<RateFinder> {
    const rows: Row[] = await this.dataSource.query(
      'SELECT rate_date, exchange_rate FROM exchange_rates WHERE tenant_id = ? AND rate_date <= ? ORDER BY rate_date',
      [scope.tenantId, scope.to],
    );
    const points = rows.map((row) => ({
      rate_date: String(row.rate_date).slice(0, 10),
      exchange_rate: num(row.exchange_rate),
    }));
    return (date) => rateOnOrBefore(date, points) ?? 0;
  }

  /** Todas las consultas llevan los mismos cuatro parámetros: empresa, razón social, desde y hasta. */
  private query(sql: string, scope: SourceScope): Promise<Row[]> {
    return this.dataSource.query(sql, [scope.tenantId, scope.fiscalId, scope.from, scope.to]);
  }
}

type RateFinder = (date: string) => number;

const NO_RATE = 'Falta el tipo de cambio de ese día';

export const VENDOR_COLUMNS =
  "COALESCE(NULLIF(v.razon_social, ''), NULLIF(v.legal_name, ''), NULLIF(v.company_name, ''), v.name) AS vendor_name, COALESCE(NULLIF(v.rfc, ''), v.tax_id) AS vendor_rfc, v.vendor_type";

function methodOf(method: unknown): keyof MethodAmounts {
  const text = String(method ?? '').toLowerCase();
  if (/cash|efectivo/.test(text)) return 'cash';
  if (/card|tarjeta/.test(text)) return 'card';
  if (/check|cheque/.test(text)) return 'check';
  return 'transfer';
}

const single = (method: keyof MethodAmounts, amount: number): MethodAmounts => ({
  cash: 0,
  transfer: 0,
  card: 0,
  check: 0,
  [method]: amount,
});
