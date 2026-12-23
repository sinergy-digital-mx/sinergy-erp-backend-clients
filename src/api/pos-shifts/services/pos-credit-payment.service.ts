import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { BillingBranch } from '../../../entities/billing/billing-branch.entity';
import { Customer } from '../../../entities/customers/customer.entity';
import { ElectronicInvoice } from '../../../entities/electronic-invoicing/electronic-invoice.entity';
import { PosCreditPayment } from '../../../entities/pos/pos-credit-payment.entity';
import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';
import { PosShiftAbono } from '../../../entities/pos/pos-shift-abono.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { SalesOrderPayment } from '../../../entities/sales-orders/sales-order-payment.entity';
import { User } from '../../../entities/users/user.entity';
import { paymentComplementFecha } from '../../electronic-invoicing/utils/payment-cfdi.util';
import { ExchangeRateService } from '../../exchange-rate/exchange-rate.service';
import { POS_CREDIT_PAYMENTS_SUBMODULE, isSubmoduleEnabled } from '../../rbac/utils/tenant-submodule.util';
import { PaymentComplementService } from '../../sales-orders/services/payment-complement.service';
import { SalesOrderPosReceiptService } from '../../sales-orders/services/sales-order-pos-receipt.service';
import { SalesOrderService } from '../../sales-orders/services/sales-order.service';
import { isInvoiceVigente, sumVigenteCommercialCreditNotes } from '../../sales-orders/utils/credit-note.util';
import { CreditPaymentAllocationDto, RegisterCreditPaymentDto } from '../dto/register-credit-payment.dto';
import { formatCustomerDisplayName } from '../mappers/pos-sale-collection.mapper';
import { PosShiftsService } from '../pos-shifts.service';
import {
  UsdDebtRates,
  appliedAtTodayRate,
  appliedMxn,
  buildCreditPaymentTicketLines,
  creditPaymentFolio,
  creditDueDate,
  creditSummary,
  orderPaymentRate,
  pendingInUsd,
  pendingToday,
} from '../utils/credit-payment.util';
import { roundPosMoney } from '../utils/cash-drawer';
import { getTodayDateString } from '../utils/unclosed-shift-alert';

const METHOD_LABELS: Record<string, string> = {
  cash: 'Efectivo',
  card: 'Tarjeta',
  transfer: 'Transferencia',
  check: 'Cheque',
};

const CUSTOMER_NAME_SQL = `COALESCE(NULLIF(c.company_name, ''), NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''), 'Sin nombre')`;

/** Orden a crédito con saldo, de la razón social. Los importes de la orden siempre están en pesos. */
const OPEN_CREDIT_SQL = `
  FROM inv_s_sales_orders so
  JOIN customers c ON c.id = so.customer_id
  LEFT JOIN (SELECT sales_order_id, SUM(amount) AS paid FROM inv_s_sales_order_payments
              WHERE tenant_id = ? GROUP BY sales_order_id) p ON p.sales_order_id = so.id
 WHERE so.tenant_id = ? AND so.fiscal_configuration_id = ? AND so.is_credit = 1
   AND so.general_status <> 'Cancelada' AND so.payment_status <> 'Pagado'
   AND so.total - COALESCE(p.paid, 0) > 0.009`;

interface CajaContext {
  collector: User;
  branch: BillingBranch;
}

/** Cobro de créditos en Caja: un solo pago para varias órdenes de un cliente. */
@Injectable()
export class PosCreditPaymentService {
  private readonly logger = new Logger(PosCreditPaymentService.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(PosCreditPayment)
    private readonly creditPaymentRepo: Repository<PosCreditPayment>,
    @InjectRepository(PosShiftAbono)
    private readonly abonoRepo: Repository<PosShiftAbono>,
    private readonly posShifts: PosShiftsService,
    @Inject(forwardRef(() => SalesOrderService))
    private readonly salesOrders: SalesOrderService,
    @Inject(forwardRef(() => SalesOrderPosReceiptService))
    private readonly receipts: SalesOrderPosReceiptService,
    @Inject(forwardRef(() => PaymentComplementService))
    private readonly complements: PaymentComplementService,
    private readonly exchangeRates: ExchangeRateService,
  ) {}

  /** Clientes con saldo. Busca por nombre, RFC o folio de la orden. */
  async listCustomers(tenantId: string, userId: string, branchId?: string, search?: string) {
    const { branch } = await this.context(tenantId, userId, branchId);
    const fiscalId = branch.fiscal_configuration_id;
    const adjustments = await this.usdDebtAdjustments(tenantId, fiscalId!);
    const term = search?.trim().slice(0, 80);
    const params: unknown[] = [tenantId, tenantId, fiscalId];
    let filter = '';
    if (term) {
      const like = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
      filter = ` AND (${CUSTOMER_NAME_SQL} LIKE ? OR CONCAT_WS(' ', c.name, c.lastname) LIKE ? OR c.fiscal_rfc LIKE ?
        OR EXISTS (SELECT 1 FROM inv_s_sales_orders f WHERE f.tenant_id = so.tenant_id
          AND f.customer_id = so.customer_id AND f.fiscal_configuration_id = so.fiscal_configuration_id
          AND f.is_credit = 1 AND f.folio LIKE ?))`;
      params.push(like, like, like, like);
    }
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT c.id AS customer_id, ${CUSTOMER_NAME_SQL} AS customer_name, c.fiscal_rfc AS rfc, COUNT(*) AS orders_count,
              SUM(so.total - COALESCE(p.paid, 0)) AS pending_mxn, MIN(so.created_at) AS oldest_at
         ${OPEN_CREDIT_SQL}${filter}
        GROUP BY c.id, customer_name, c.fiscal_rfc ORDER BY pending_mxn DESC LIMIT 60`,
      params,
    );
    const customers = rows.map((row) => ({
      customer_id: Number(row.customer_id),
      customer_name: String(row.customer_name),
      rfc: row.rfc || null,
      orders_count: Number(row.orders_count),
      pending_mxn: roundPosMoney(Number(row.pending_mxn) + (adjustments.get(Number(row.customer_id)) ?? 0)),
      oldest_at: row.oldest_at,
    }));
    return customers.sort((a, b) => b.pending_mxn - a.pending_mxn);
  }

  /** Órdenes con saldo del cliente, la más vieja primero, de cualquier sucursal de la razón social. */
  async listOrders(tenantId: string, userId: string, customerId: number, branchId?: string) {
    const { branch } = await this.context(tenantId, userId, branchId);
    const [dailyRate, creditRows] = await Promise.all([
      this.dailyRate(tenantId),
      this.dataSource.query(
        `SELECT credit_enabled, credit_amount, credit_currency, credit_days FROM customer_credits
          WHERE tenant_id = ? AND customer_id = ? AND fiscal_configuration_id = ? LIMIT 1`,
        [tenantId, customerId, branch.fiscal_configuration_id],
      ),
    ]);
    const creditDays: number | null = creditRows[0]?.credit_days ?? null;
    const today = getTodayDateString();
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT so.id, so.folio, so.created_at, so.total, so.currency, so.exchange_rate, COALESCE(p.paid, 0) AS paid,
              (SELECT DATE_FORMAT(MAX(l.due_date), '%Y-%m-%d') FROM acc_customer_debt_ledger l
                WHERE l.tenant_id = so.tenant_id AND l.sales_order_id = so.id AND l.movement_type = 'charge') AS due_date,
              (SELECT CONCAT_WS(' ', b.code, b.city) FROM billing_branches b WHERE b.id = so.billing_branch_id) AS branch_name
         ${OPEN_CREDIT_SQL} AND so.customer_id = ?
        ORDER BY so.created_at ASC, so.folio ASC LIMIT 300`,
      [tenantId, tenantId, branch.fiscal_configuration_id, customerId],
    );
    const invoices = await this.invoicesByOrder(tenantId, rows.map((row) => String(row.id)));
    const orders = rows
      .map((row) => {
        const own = invoices.get(String(row.id)) ?? [];
        const total = roundPosMoney(Number(row.total));
        const balance = this.salesOrders.buildPaymentSummary(
          { total, currency: row.currency } as SalesOrder,
          [{ amount: Number(row.paid) } as SalesOrderPayment],
          sumVigenteCommercialCreditNotes(own),
        ).amount_pending;
        // Facturada en dólares: hoy debe esos dólares al tipo de cambio del día.
        const usdDebt = usdDebtRates(own, row.exchange_rate, dailyRate);
        const pending = usdDebt && balance > 0.009 ? pendingToday(balance, usdDebt) : balance;
        const rate = usdDebt?.today ?? orderPaymentRate(row, dailyRate);
        const dueDate: string | null = row.due_date ?? creditDueDate(row.created_at, creditDays);
        const income = own.find((invoice) => invoice.tipo_comprobante === 'I' && invoice.invoice_role !== 'advance' && isInvoiceVigente(invoice));
        return {
          id: String(row.id),
          folio: String(row.folio),
          created_at: row.created_at,
          branch_name: row.branch_name ?? null,
          document_currency: row.currency === 'USD' ? 'USD' : 'MXN',
          due_date: dueDate,
          overdue: !!dueDate && dueDate < today,
          total_mxn: total,
          paid_mxn: roundPosMoney(total - balance),
          pending_mxn: pending,
          exchange_rate: rate,
          pending_usd: usdDebt ? pendingInUsd(balance, usdDebt.invoice) : rate ? pendingInUsd(pending, rate) : null,
          usd_invoice: !!usdDebt,
          invoice: income
            ? { folio: [income.series, income.folio].filter(Boolean).join(' '), needs_complement: Number(income.is_ppd) === 1 }
            : null,
        };
      })
      .filter((order) => order.pending_mxn > 0.009);
    const used = roundPosMoney(orders.reduce((sum, order) => sum + order.pending_mxn, 0));
    const overdue = roundPosMoney(orders.reduce((sum, order) => sum + (order.overdue ? order.pending_mxn : 0), 0));
    return { orders, usd_exchange_rate: dailyRate, credit: creditSummary(creditRows[0], used, overdue, dailyRate) };
  }

  /** Productos y pagos de una orden a crédito, para revisarla antes de cobrar. Importes en pesos, con impuestos. */
  async orderDetail(tenantId: string, userId: string, orderId: string, branchId?: string) {
    const { branch } = await this.context(tenantId, userId, branchId);
    const [order] = await this.dataSource.query(
      `SELECT so.id, so.folio, so.notes, TRIM(CONCAT_WS(' ', u.first_name, u.last_name)) AS seller_name
         FROM inv_s_sales_orders so LEFT JOIN users u ON u.id = COALESCE(so.seller_user_id, so.created_by)
        WHERE so.id = ? AND so.tenant_id = ? AND so.fiscal_configuration_id = ? AND so.is_credit = 1`,
      [orderId, tenantId, branch.fiscal_configuration_id],
    );
    if (!order) throw new NotFoundException('Orden a crédito no encontrada');
    const [lines, payments]: Array<Array<Record<string, any>>> = await Promise.all([
      this.dataSource.query(
        `SELECT d.id, COALESCE(NULLIF(d.custom_description, ''), p.name) AS name, d.quantity, uc.name AS uom,
                d.quantity * (d.unit_price - d.discount_unit + d.iva_unit + d.ieps_unit) AS total
           FROM inv_s_sales_order_details d
           LEFT JOIN products p ON p.id = d.product_id
           LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
           LEFT JOIN uom_catalog uc ON uc.id = pu.uom_catalog_id
          WHERE d.sales_order_id = ? ORDER BY d.created_at, d.id`,
        [orderId],
      ),
      this.dataSource.query(
        `SELECT id, amount, DATE_FORMAT(payment_date, '%Y-%m-%d') AS payment_date, payment_method, reference_number
           FROM inv_s_sales_order_payments WHERE tenant_id = ? AND sales_order_id = ? ORDER BY payment_date, created_at`,
        [tenantId, orderId],
      ),
    ]);
    return {
      id: order.id,
      folio: order.folio,
      seller_name: order.seller_name || null,
      notes: order.notes || null,
      lines: lines.map((line) => ({
        id: line.id,
        name: line.name || 'Producto',
        quantity: Number(line.quantity),
        uom: line.uom || null,
        total_mxn: roundPosMoney(Number(line.total)),
      })),
      payments: payments.map((payment) => ({
        id: payment.id,
        amount_mxn: roundPosMoney(Number(payment.amount)),
        payment_date: payment.payment_date,
        method_label: METHOD_LABELS[payment.payment_method] ?? payment.payment_method ?? '',
        reference: payment.reference_number || null,
      })),
    };
  }

  async register(tenantId: string, userId: string, dto: RegisterCreditPaymentDto) {
    const { branch, collector } = await this.context(tenantId, userId, dto.billing_branch_id, dto.collected_by_user_id);
    const repeated = await this.creditPaymentRepo.findOne({ where: { tenant_id: tenantId, request_id: dto.request_id } });
    if (repeated) return this.view(repeated);

    const shift = await this.posShifts.openShiftOfBranch(tenantId, branch.id);
    if (!shift) {
      throw new BadRequestException('No hay corte abierto. El pago no se registró.');
    }
    const reference = dto.reference_number?.trim() || null;
    const method = dto.payment_method;
    if (!reference && (method === PosSalePaymentMethod.TRANSFER || method === PosSalePaymentMethod.CHECK)) {
      throw new BadRequestException('Escribe la referencia de la transferencia o el cheque.');
    }
    if (reference && method === PosSalePaymentMethod.TRANSFER) {
      await this.posShifts.assertTransferReferencesAreNew(tenantId, [{ amount_mxn: 0, reference }]);
    }
    const ids = dto.allocations.map((item) => item.sales_order_id);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Hay una orden repetida en el pago.');
    }
    const usd = dto.currency === 'USD';
    const dailyRate = await this.dailyRate(tenantId);
    if (usd && !dailyRate) {
      throw new BadRequestException('No hay tipo de cambio del día para recibir dólares.');
    }
    if (dto.exchange_rate && dailyRate && Math.abs(dto.exchange_rate - dailyRate) > 0.00001) {
      throw new BadRequestException('El tipo de cambio del día cambió. Vuelve a abrir el cliente.');
    }

    let payments: SalesOrderPayment[] = [];
    let credit: PosCreditPayment;
    try {
      ({ credit, payments } = await this.dataSource.transaction((manager) =>
        this.apply(manager, { tenantId, dto, branch, shiftId: shift.id, collectorId: collector.id, reference, dailyRate }),
      ));
    } catch (error) {
      // Doble envío al mismo tiempo: el índice único deja pasar solo uno.
      const winner = await this.creditPaymentRepo.findOne({ where: { tenant_id: tenantId, request_id: dto.request_id } });
      if (winner) return this.view(winner);
      throw error;
    }
    await this.salesOrders.capturePosPayments(tenantId, collector.id, payments);
    await this.stampPending(credit, collector.id);
    return this.view(await this.creditPaymentRepo.findOneByOrFail({ id: credit.id }));
  }

  /** Últimos cobros de la sucursal, para reimprimir o volver a timbrar. */
  async listRecent(tenantId: string, userId: string, branchId?: string) {
    const { branch } = await this.context(tenantId, userId, branchId);
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT cp.id, cp.number, cp.created_at, cp.payment_method, cp.currency, cp.amount, cp.amount_mxn,
              cp.complement_status, cp.complement_error, ${CUSTOMER_NAME_SQL} AS customer_name,
              (SELECT COUNT(*) FROM pos_shift_abonos a WHERE a.credit_payment_id = cp.id) AS orders_count
         FROM pos_credit_payments cp JOIN customers c ON c.id = cp.customer_id
        WHERE cp.tenant_id = ? AND cp.billing_branch_id = ?
        ORDER BY cp.created_at DESC LIMIT 30`,
      [tenantId, branch.id],
    );
    return rows.map((row) => ({
      ...row,
      folio: creditPaymentFolio(Number(row.number)),
      method_label: METHOD_LABELS[String(row.payment_method)] ?? '',
      amount: Number(row.amount),
      amount_mxn: Number(row.amount_mxn),
      orders_count: Number(row.orders_count),
    }));
  }

  async findOne(tenantId: string, userId: string, id: string, branchId?: string) {
    await this.context(tenantId, userId, branchId);
    return this.view(await this.load(tenantId, id));
  }

  /** Vuelve a intentar el complemento de pago que no se pudo timbrar. */
  async retryComplement(tenantId: string, userId: string, id: string, branchId?: string) {
    await this.context(tenantId, userId, branchId);
    const credit = await this.load(tenantId, id);
    await this.stampPending(credit, userId);
    return this.view(await this.load(tenantId, id));
  }

  /** Todo o nada: bloquea las órdenes, valida los saldos y guarda pagos y abonos. */
  private async apply(
    manager: EntityManager,
    input: {
      tenantId: string;
      dto: RegisterCreditPaymentDto;
      branch: BillingBranch;
      shiftId: string;
      collectorId: string;
      reference: string | null;
      dailyRate: number | null;
    },
  ): Promise<{ credit: PosCreditPayment; payments: SalesOrderPayment[] }> {
    const { tenantId, dto, branch } = input;
    const ids = dto.allocations.map((item) => item.sales_order_id);
    const orders = await manager.getRepository(SalesOrder).find({
      where: { id: In(ids), tenant_id: tenantId },
      order: { id: 'ASC' },
      loadEagerRelations: false,
      lock: { mode: 'pessimistic_write' },
    });
    const byId = new Map(orders.map((order) => [order.id, order]));
    const previous = await manager.getRepository(SalesOrderPayment).find({
      where: { sales_order_id: In(ids), tenant_id: tenantId },
    });
    const invoices = await this.invoicesByOrder(tenantId, ids);

    const applied: Array<{
      order: SalesOrder;
      item: CreditPaymentAllocationDto;
      paid: SalesOrderPayment[];
      notes: number;
      /** Baja del saldo de la orden. */
      amountMxn: number;
      /** Recibido, en pesos. Distinto de `amountMxn` si pagó en pesos una factura en dólares. */
      receivedMxn: number;
      usdDebt: UsdDebtRates | null;
    }> = [];
    for (const item of dto.allocations) {
      const order = byId.get(item.sales_order_id);
      if (!order) throw new NotFoundException('Una de las órdenes ya no existe.');
      if (Number(order.customer_id) !== dto.customer_id) {
        throw new BadRequestException(`${order.folio} es de otro cliente.`);
      }
      if (order.fiscal_configuration_id !== branch.fiscal_configuration_id) {
        throw new BadRequestException(`${order.folio} es de otra razón social.`);
      }
      if (!order.is_credit || order.general_status === 'Cancelada') {
        throw new BadRequestException(`${order.folio} ya no es una orden a crédito vigente.`);
      }
      const paid = previous.filter((payment) => payment.sales_order_id === order.id);
      const notes = await this.salesOrders.vigenteCreditNotesTotal(order);
      const pending = this.salesOrders.buildPaymentSummary(order, paid, notes).amount_pending;
      const own = invoices.get(order.id) ?? [];
      const usdDebt = usdDebtRates(own, order.exchange_rate, input.dailyRate);
      if (!usdDebt && usdInvoiceRate(own, order.exchange_rate)) {
        throw new BadRequestException('No hay tipo de cambio del día para cobrar una factura en dólares.');
      }
      const inPesos = dto.currency === 'MXN' && usdDebt;
      const amountMxn = inPesos
        ? appliedAtTodayRate(item.amount, pending, inPesos)
        : appliedMxn(item.amount, dto.currency, pending, usdDebt?.invoice ?? orderPaymentRate(order, input.dailyRate));
      if (amountMxn == null || amountMxn <= 0) {
        throw new BadRequestException(
          `El abono de ${order.folio} no coincide con su saldo actual ($${(usdDebt ? pendingToday(pending, usdDebt) : pending).toFixed(2)}). Vuelve a abrir el cliente.`,
        );
      }
      const receivedMxn = dto.currency === 'MXN' ? roundPosMoney(item.amount) : amountMxn;
      applied.push({ order, item, paid, notes, amountMxn, receivedMxn, usdDebt });
    }

    const [last] = await manager.query(
      'SELECT COALESCE(MAX(number), 0) AS number FROM pos_credit_payments WHERE tenant_id = ? FOR UPDATE',
      [tenantId],
    );
    const number = Number(last?.number ?? 0) + 1;
    const total = (key: (row: (typeof applied)[number]) => number) =>
      roundPosMoney(applied.reduce((sum, row) => sum + key(row), 0));
    const credit = await manager.getRepository(PosCreditPayment).save(
      manager.getRepository(PosCreditPayment).create({
        id: uuidv4(),
        tenant_id: tenantId,
        number,
        request_id: dto.request_id,
        customer_id: dto.customer_id,
        fiscal_configuration_id: branch.fiscal_configuration_id,
        billing_branch_id: branch.id,
        pos_daily_shift_id: input.shiftId,
        payment_method: dto.payment_method,
        currency: dto.currency,
        amount: total((row) => row.item.amount),
        exchange_rate: dto.currency === 'USD' || applied.some((row) => row.usdDebt) ? input.dailyRate : null,
        amount_mxn: total((row) => row.receivedMxn),
        reference_number: input.reference,
        complement_status: 'pending',
        created_by: input.collectorId,
      }),
    );

    const payments: SalesOrderPayment[] = [];
    for (const row of applied) {
      const { order, item, amountMxn, receivedMxn, usdDebt } = row;
      const payment = manager.getRepository(SalesOrderPayment).create({
        id: uuidv4(),
        tenant_id: tenantId,
        sales_order_id: order.id,
        payment_date: new Date(getTodayDateString()),
        amount: amountMxn,
        currency: 'MXN',
        payment_method: dto.payment_method,
        reference_number: input.reference,
        notes: [
          `Cobro de créditos ${creditPaymentFolio(number)}`,
          ...(usdDebt && dto.currency === 'MXN'
            ? [`Recibido $${receivedMxn.toFixed(2)} al tipo de cambio del día ${usdDebt.today} (factura a ${usdDebt.invoice})`]
            : []),
        ].join('. '),
        source: 'pos_cobranza',
        created_by: input.collectorId,
      });
      await manager.getRepository(SalesOrderPayment).save(payment);
      payments.push(payment);
      const summary = this.salesOrders.buildPaymentSummary(order, [...row.paid, payment], row.notes);
      await manager.getRepository(SalesOrder).update(
        { id: order.id, tenant_id: tenantId },
        { payment_status: summary.payment_status, updated_by: input.collectorId },
      );
      const only = (method: PosSalePaymentMethod) => (dto.payment_method === method ? receivedMxn : 0);
      await manager.getRepository(PosShiftAbono).save(
        manager.getRepository(PosShiftAbono).create({
          id: uuidv4(),
          tenant_id: tenantId,
          sales_order_id: order.id,
          pos_daily_shift_id: input.shiftId,
          sales_order_payment_id: payment.id,
          payment_method: dto.payment_method,
          amount_mxn: receivedMxn,
          amount_cash_mxn: only(PosSalePaymentMethod.CASH),
          amount_transfer_mxn: only(PosSalePaymentMethod.TRANSFER),
          amount_card_mxn: only(PosSalePaymentMethod.CARD),
          amount_check_mxn: only(PosSalePaymentMethod.CHECK),
          reference_number: input.reference,
          credit_payment_id: credit.id,
          received_currency: dto.currency,
          received_amount: item.amount,
          balance_after_mxn: summary.amount_pending,
          created_by: input.collectorId,
        }),
      );
    }
    return { credit, payments };
  }

  /** Timbra lo que falte. El dinero ya está registrado: si falla, queda para reintentar. */
  private async stampPending(credit: PosCreditPayment, userId: string): Promise<void> {
    const claim = await this.dataSource.query(
      `UPDATE pos_credit_payments SET complement_status = 'stamping', updated_at = NOW()
        WHERE id = ? AND (complement_status IN ('pending', 'failed')
           OR (complement_status = 'stamping' AND updated_at < NOW() - INTERVAL 5 MINUTE))`,
      [credit.id],
    );
    if (!claim?.affectedRows) return;

    let status: PosCreditPayment['complement_status'] = 'failed';
    let message: string | null = null;
    try {
      const abonos = await this.abonoRepo.find({ where: { credit_payment_id: credit.id }, order: { created_at: 'ASC' } });
      // Un intento anterior pudo timbrar sin alcanzar a anotarlo: se busca antes de repetir.
      for (const abono of abonos.filter((row) => !row.complement_invoice_id)) {
        const done = (await this.complements.findForOrder(credit.tenant_id, abono.sales_order_id)).find(
          (invoice) =>
            isInvoiceVigente(invoice) &&
            this.complements.documentsOf(invoice).some((document) => document.payment_id === abono.sales_order_payment_id),
        );
        if (done) {
          abono.complement_invoice_id = done.id;
          await this.abonoRepo.update({ id: abono.id }, { complement_invoice_id: done.id });
        }
      }
      const missing = abonos.filter((abono) => !abono.complement_invoice_id);
      const payments = await this.dataSource.getRepository(SalesOrderPayment).find({
        where: { id: In(missing.map((abono) => abono.sales_order_payment_id)), tenant_id: credit.tenant_id },
      });
      const appliedOf = new Map(payments.map((payment) => [payment.id, Number(payment.amount)]));
      const result = missing.length
        ? await this.complements.stamp(
            credit.tenant_id,
            userId,
            creditPaymentFolio(credit.number),
            [
              {
                paymentDate: paymentComplementFecha(new Date(credit.created_at)),
                paymentMethod: credit.payment_method,
                reference: credit.reference_number,
                currency: credit.currency,
                exchangeRate: credit.exchange_rate == null ? null : Number(credit.exchange_rate),
                lines: missing.map((abono) => ({
                  salesOrderId: abono.sales_order_id,
                  paymentId: abono.sales_order_payment_id,
                  amount: Number(abono.received_amount),
                  amountMxn: appliedOf.get(abono.sales_order_payment_id) ?? Number(abono.amount_mxn),
                  settles: Number(abono.balance_after_mxn) <= 0.009,
                })),
              },
            ],
            { credit_payment_id: credit.id, credit_payment_folio: creditPaymentFolio(credit.number) },
          )
        : null;
      for (const { invoice, documents } of result?.stamped ?? []) {
        await this.abonoRepo.update(
          { sales_order_payment_id: In(documents.map((document) => document.payment_id)) },
          { complement_invoice_id: invoice.id },
        );
      }
      if (result?.failed.length) {
        message = [...new Set(result.failed.map((item) => item.reason))].join(' ');
      } else {
        const stamped = result?.stamped.length || abonos.some((abono) => abono.complement_invoice_id);
        status = stamped ? 'stamped' : 'none';
      }
    } catch (error) {
      message = error instanceof Error ? error.message : 'No se pudo timbrar el complemento de pago';
      this.logger.error(`Complemento del cobro ${creditPaymentFolio(credit.number)}: ${message}`);
    }
    await this.creditPaymentRepo.update(
      { id: credit.id },
      { complement_status: status, complement_error: message?.slice(0, 500) ?? null },
    );
  }

  /** Cobro con sus órdenes, complementos y el recibo listo para imprimir. */
  private async view(credit: PosCreditPayment) {
    const manager = this.dataSource.manager;
    const abonos = await this.abonoRepo.find({ where: { credit_payment_id: credit.id }, order: { created_at: 'ASC' } });
    const [orders, customer, branch, cashier, invoices, balance] = await Promise.all([
      manager.getRepository(SalesOrder).find({
        where: { id: In(abonos.map((abono) => abono.sales_order_id)) },
        select: { id: true, folio: true, created_at: true, exchange_rate: true },
        loadEagerRelations: false,
      }),
      manager.getRepository(Customer).findOne({ where: { id: credit.customer_id, tenant_id: credit.tenant_id } }),
      manager.getRepository(BillingBranch).findOne({
        where: { id: credit.billing_branch_id },
        relations: ['fiscal_configuration'],
      }),
      manager.getRepository(User).findOne({ where: { id: credit.created_by } }),
      this.invoicesByOrder(credit.tenant_id, abonos.map((abono) => abono.sales_order_id)),
      this.customerBalance(credit),
    ]);
    const complementIds = [...new Set(abonos.map((abono) => abono.complement_invoice_id).filter((id): id is string => !!id))];
    const complements = complementIds.length
      ? await manager.getRepository(ElectronicInvoice).find({
          where: { id: In(complementIds) },
          select: { id: true, uuid: true, series: true, folio: true },
        })
      : [];
    const orderOf = new Map(orders.map((order) => [order.id, order]));
    const lines = abonos
      .map((abono) => {
        const order = orderOf.get(abono.sales_order_id);
        const income = invoices
          .get(abono.sales_order_id)
          ?.find((invoice) => invoice.tipo_comprobante === 'I' && invoice.invoice_role !== 'advance' && isInvoiceVigente(invoice));
        const invoiceRate = usdInvoiceRate(invoices.get(abono.sales_order_id) ?? [], order?.exchange_rate);
        const balanceMxn = Number(abono.balance_after_mxn ?? 0);
        return {
          sales_order_id: abono.sales_order_id,
          folio: order?.folio ?? '—',
          order_date: order?.created_at ?? null,
          invoice: income ? [income.series, income.folio].filter(Boolean).join(' ') : null,
          amount: Number(abono.received_amount),
          amount_mxn: Number(abono.amount_mxn),
          balance_mxn: balanceMxn,
          balance_usd: invoiceRate ? pendingInUsd(balanceMxn, invoiceRate) : null,
          complement_invoice_id: abono.complement_invoice_id,
        };
      })
      .sort((a, b) => +new Date(a.order_date ?? 0) - +new Date(b.order_date ?? 0));

    const data = {
      folio: creditPaymentFolio(credit.number),
      created_at: credit.created_at,
      customer_name: (customer && formatCustomerDisplayName(customer)) || '',
      cashier_name: [cashier?.first_name, cashier?.last_name].filter(Boolean).join(' '),
      branch_name: [branch?.code, branch?.city].filter(Boolean).join(' '),
      method_label: `${METHOD_LABELS[credit.payment_method] ?? ''}${credit.currency === 'USD' ? ' en dolares' : ''}`,
      reference: credit.reference_number,
      currency: credit.currency,
      amount: Number(credit.amount),
      exchange_rate: credit.exchange_rate == null ? null : Number(credit.exchange_rate),
      amount_mxn: Number(credit.amount_mxn),
      lines,
      customer_balance_mxn: balance,
      complements: complements.map((invoice) => ({
        id: invoice.id,
        folio: [invoice.series, invoice.folio].filter(Boolean).join(' '),
        uuid: invoice.uuid ?? '',
      })),
      complement_pending: ['pending', 'stamping', 'failed'].includes(credit.complement_status),
    };
    const escpos = await this.receipts.buildCorteTicketBase64(
      credit.tenant_id,
      credit.fiscal_configuration_id,
      credit.billing_branch_id,
      buildCreditPaymentTicketLines(data),
      branch?.fiscal_configuration?.razon_social ?? '',
    );
    return {
      id: credit.id,
      ...data,
      complement_status: credit.complement_status,
      complement_error: credit.complement_error,
      ticket: { escpos_base64: escpos, print_mode: 'raw_escpos_base64' as const },
    };
  }

  private async customerBalance(credit: PosCreditPayment): Promise<number> {
    const [row] = await this.dataSource.query(
      `SELECT COALESCE(SUM(so.total - COALESCE(p.paid, 0)), 0) AS pending ${OPEN_CREDIT_SQL} AND so.customer_id = ?`,
      [credit.tenant_id, credit.tenant_id, credit.fiscal_configuration_id, credit.customer_id],
    );
    const adjustments = await this.usdDebtAdjustments(credit.tenant_id, credit.fiscal_configuration_id, credit.customer_id);
    return roundPosMoney(Number(row?.pending ?? 0) + (adjustments.get(credit.customer_id) ?? 0));
  }

  /** Por cliente, lo que cambia su saldo en pesos al pasar las facturas en dólares al tipo de cambio del día. */
  private async usdDebtAdjustments(tenantId: string, fiscalId: string, customerId?: number): Promise<Map<number, number>> {
    const result = new Map<number, number>();
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT so.id, so.customer_id, so.exchange_rate, so.total - COALESCE(p.paid, 0) AS pending ${OPEN_CREDIT_SQL}
          AND EXISTS (SELECT 1 FROM electronic_invoices e WHERE e.tenant_id = so.tenant_id
            AND e.source_module = 'sales_orders' AND e.source_id = so.id AND e.currency = 'USD')
          ${customerId == null ? '' : 'AND so.customer_id = ?'}`,
      [tenantId, tenantId, fiscalId, ...(customerId == null ? [] : [customerId])],
    );
    if (!rows.length) return result;
    const [dailyRate, invoices] = await Promise.all([
      this.dailyRate(tenantId),
      this.invoicesByOrder(tenantId, rows.map((row) => String(row.id))),
    ]);
    for (const row of rows) {
      const rates = usdDebtRates(invoices.get(String(row.id)) ?? [], row.exchange_rate, dailyRate);
      if (!rates) continue;
      const pending = roundPosMoney(Number(row.pending));
      const id = Number(row.customer_id);
      result.set(id, (result.get(id) ?? 0) + pendingToday(pending, rates) - pending);
    }
    return result;
  }

  private async load(tenantId: string, id: string): Promise<PosCreditPayment> {
    const credit = await this.creditPaymentRepo.findOne({ where: { id, tenant_id: tenantId } });
    if (!credit) throw new NotFoundException('Cobro de créditos no encontrado');
    return credit;
  }

  private async context(
    tenantId: string,
    userId: string,
    branchId?: string,
    collectorId?: string,
  ): Promise<CajaContext> {
    const enabled = await isSubmoduleEnabled(
      (sql, params) => this.dataSource.query(sql, params),
      tenantId,
      POS_CREDIT_PAYMENTS_SUBMODULE,
    );
    if (!enabled) {
      throw new ForbiddenException('El cobro de créditos no está activo en esta organización.');
    }
    const caja = await this.posShifts.cajaContext(tenantId, userId, branchId, collectorId);
    const branch = await this.dataSource
      .getRepository(BillingBranch)
      .findOne({ where: { id: caja.branchId, fiscal_configuration: { tenant_id: tenantId } } });
    if (!branch?.fiscal_configuration_id) {
      throw new BadRequestException('La sucursal de esta caja no tiene razón social.');
    }
    return { collector: caja.collector, branch };
  }

  private async dailyRate(tenantId: string): Promise<number | null> {
    const row = await this.exchangeRates.getDailyRate(tenantId);
    const rate = Number(row?.exchange_rate ?? 0);
    return rate > 0 ? rate : null;
  }

  /** Facturas de las órdenes sin cargar los XML; `is_ppd` dice si llevan complemento. */
  private async invoicesByOrder(tenantId: string, ids: string[]): Promise<Map<string, OrderInvoiceRow[]>> {
    const map = new Map<string, OrderInvoiceRow[]>();
    if (!ids.length) return map;
    const rows: OrderInvoiceRow[] = await this.dataSource.query(
      `SELECT id, source_id, uuid, series, folio, total, COALESCE(tipo_comprobante, 'I') AS tipo_comprobante, invoice_role,
              related_invoice_id, stamp_status, sat_status, LOCATE('MetodoPago="PPD"', xml_stamped) > 0 AS is_ppd, currency,
              REGEXP_SUBSTR(xml_stamped, 'TipoCambio="[0-9.]+"') AS rate_attribute
         FROM electronic_invoices
        WHERE tenant_id = ? AND source_module = 'sales_orders' AND source_id IN (${ids.map(() => '?').join(', ')})
        ORDER BY is_ppd DESC, total DESC`,
      [tenantId, ...ids],
    );
    for (const row of rows) map.set(row.source_id, [...(map.get(row.source_id) ?? []), row]);
    return map;
  }
}

interface OrderInvoiceRow {
  id: string;
  source_id: string;
  uuid: string | null;
  series: string | null;
  folio: string | null;
  total: string;
  tipo_comprobante: string;
  invoice_role: string | null;
  related_invoice_id: string | null;
  stamp_status: string;
  sat_status: string | null;
  is_ppd: number;
  currency: string | null;
  /** `TipoCambio="19.1"`, tal como viene en el XML. */
  rate_attribute: string | null;
}

/** Tipo de cambio de la factura vigente en dólares; `null` si la orden no está facturada en dólares. */
function usdInvoiceRate(invoices: OrderInvoiceRow[], orderRate: number | string | null | undefined): number | null {
  const income = invoices.find(
    (invoice) => invoice.tipo_comprobante === 'I' && invoice.invoice_role !== 'advance' && isInvoiceVigente(invoice),
  );
  if (income?.currency !== 'USD') return null;
  const own = Number(/[0-9.]+/.exec(income.rate_attribute ?? '')?.[0]);
  return (own > 1 ? own : Number(orderRate)) || null;
}

function usdDebtRates(
  invoices: OrderInvoiceRow[],
  orderRate: number | string | null | undefined,
  dailyRate: number | null,
): UsdDebtRates | null {
  const invoice = usdInvoiceRate(invoices, orderRate);
  return invoice && dailyRate ? { invoice, today: dailyRate } : null;
}
