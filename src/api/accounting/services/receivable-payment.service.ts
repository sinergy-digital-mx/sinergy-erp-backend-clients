import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { BankAccount } from '../../../entities/accounting/bank-account.entity';
import { ReceivableComplementStatus, ReceivablePayment } from '../../../entities/accounting/receivable-payment.entity';
import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';
import { SalesOrderPayment } from '../../../entities/sales-orders/sales-order-payment.entity';
import { companyFolioScope, nextFolio } from '../../billing/utils/company-folio.util';
import { getTodayDateString } from '../../pos-shifts/utils/unclosed-shift-alert';
import { ComplementPaymentLine, PaymentComplementService } from '../../sales-orders/services/payment-complement.service';
import { OrderDocumentService } from '../../sales-orders/services/order-document.service';
import { SalesOrderService } from '../../sales-orders/services/sales-order.service';
import { CreateReceivablePaymentDto } from '../dto/receivables.dto';
import { roundDebtMoney } from '../utils/customer-debt-ledger.util';
import { ReceivableDocument, receivableGroupKey } from '../utils/receivables.util';
import { ReceivablesService } from './receivables.service';

export interface PaymentPart {
  document: ReceivableDocument;
  amount: number;
}

/** Reparte el pago: primero lo que vence antes. */
export function distributePayment(documents: ReceivableDocument[], amount: number): PaymentPart[] {
  let left = amount;
  return [...documents]
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.date.localeCompare(b.date) || a.folio.localeCompare(b.folio))
    .map((document) => {
      const part = roundDebtMoney(Math.min(left, document.balance));
      left = roundDebtMoney(left - part);
      return { document, amount: part };
    })
    .filter((part) => part.amount > 0.009);
}

/** Lo que quien cobra puso en cada venta; error si no cuadra con el pago o con el saldo. */
export function explicitParts(documents: ReceivableDocument[], orderIds: string[], amounts: number[], total: number): PaymentPart[] {
  if (amounts.length !== orderIds.length) throw new BadRequestException('Falta indicar cuánto se aplica a cada venta.');
  if (Math.abs(amounts.reduce((sum, value) => sum + value, 0) - total) > 0.005) {
    throw new BadRequestException('Lo aplicado a cada venta no suma el importe del pago.');
  }
  const byId = new Map(documents.map((document) => [document.sales_order_id, document]));
  return orderIds.map((id, index) => {
    const document = byId.get(id)!;
    if (amounts[index] > document.balance + 0.001) {
      throw new BadRequestException(`Lo aplicado a ${document.folio} pasa de su saldo ($${document.balance.toFixed(2)}).`);
    }
    return { document, amount: roundDebtMoney(amounts[index]) };
  });
}

/** Un pago del cliente para una o varias ventas, con su complemento si hay facturas PPD. */
@Injectable()
export class ReceivablePaymentService {
  private readonly logger = new Logger(ReceivablePaymentService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly receivables: ReceivablesService,
    private readonly salesOrders: SalesOrderService,
    private readonly complements: PaymentComplementService,
    private readonly orderDocuments: OrderDocumentService,
  ) {}

  create(tenantId: string, userId: string, dto: CreateReceivablePaymentDto) {
    return this.exclusive(tenantId, () => this.register(tenantId, userId, dto));
  }

  private async register(tenantId: string, userId: string, dto: CreateReceivablePaymentDto) {
    const today = getTodayDateString();
    if (dto.payment_date > today) throw new BadRequestException('La fecha del pago no puede ser futura.');
    const reference = dto.reference_number?.trim();
    if (!reference && [PosSalePaymentMethod.TRANSFER, PosSalePaymentMethod.CHECK].includes(dto.payment_method)) {
      throw new BadRequestException('Escribe la referencia de la transferencia o el cheque.');
    }
    const { documents: found, parties } = await this.receivables.documents(tenantId, { orderIds: dto.order_ids, cutDate: '9999-12-31' });
    const documents = found.filter((document) => document.balance > 0.009);
    const pending = roundDebtMoney(documents.reduce((total, document) => total + document.balance, 0));
    if (documents.length !== dto.order_ids.length || Math.abs(pending - dto.expected_pending) > 0.01) {
      throw new BadRequestException('El saldo de estas ventas cambió. Actualiza y revisa antes de registrar el pago.');
    }
    if (new Set(documents.map((document) => receivableGroupKey(parties.get(document.customer_id)!))).size > 1) {
      throw new BadRequestException('El pago debe ser de un solo cliente o razón social.');
    }
    if (new Set(documents.map((document) => document.fiscal_configuration_id)).size > 1) {
      throw new BadRequestException('Las ventas son de distintas razones sociales de tu empresa. Regístralas por separado.');
    }
    const remission = documents.find((document) => !document.invoice);
    if (remission && (await this.orderDocuments.usesFolios(tenantId))) {
      throw new BadRequestException(`${remission.folio} es remisión. Factúrala antes de aplicar el pago.`);
    }
    if (documents.some((document) => document.currency !== 'MXN')) {
      throw new BadRequestException('Aquí solo se cobran ventas en pesos. Las de dólares se cobran desde la orden.');
    }
    if (dto.amount > pending + 0.001) throw new BadRequestException(`El pago pasa del saldo ($${pending.toFixed(2)}).`);
    // Una venta en pesos facturada en dólares cambia de saldo con el tipo de cambio del día: la convierte la orden.
    for (const document of documents.filter((item) => item.invoice)) {
      const quote = await this.salesOrders.getPaymentQuote(document.sales_order_id, tenantId, dto.payment_date);
      if (quote.enabled && quote.usd_debt) {
        throw new BadRequestException(`La factura de ${document.folio} está en dólares. Cóbrala desde la orden.`);
      }
    }
    const parts = dto.amounts
      ? explicitParts(documents, dto.order_ids, dto.amounts, dto.amount)
      : distributePayment(documents, dto.amount);
    const account = await this.account(tenantId, dto, documents[0].fiscal_configuration_id);

    const header = await this.createHeader(tenantId, userId, account?.id ?? null, documents[0].fiscal_configuration_id);
    const lines: ComplementPaymentLine[] = [];
    const paid: Array<{ folio: string; amount: number; balance: number }> = [];
    let failure: string | null = null;
    for (const { document, amount } of parts) {
      try {
        const { payment, summary } = await this.salesOrders.createPayment(
          document.sales_order_id,
          {
            amount,
            payment_date: dto.payment_date,
            payment_method: dto.payment_method,
            currency: 'MXN',
            reference_number: reference,
            notes: parts.length > 1 ? `${header.folio}: pago de ${parts.length} ventas por $${dto.amount.toFixed(2)}` : header.folio,
          },
          tenantId,
          userId,
        );
        await this.dataSource.getRepository(SalesOrderPayment).update({ id: payment.id, tenant_id: tenantId }, { receivable_payment_id: header.id });
        paid.push({ folio: document.folio, amount, balance: roundDebtMoney(document.balance - amount) });
        lines.push({
          salesOrderId: document.sales_order_id,
          paymentId: payment.id,
          amount,
          amountMxn: amount,
          settles: summary.payment_status === 'Pagado',
        });
      } catch (error) {
        failure = `${document.folio}: ${error instanceof Error ? error.message : 'no se pudo registrar el pago'}`;
        this.logger.error(`Pago ${header.folio}: ${failure}`);
        break;
      }
    }
    if (!paid.length) {
      await this.dataSource.getRepository(ReceivablePayment).delete({ id: header.id });
      throw new BadRequestException(failure ?? 'No se registró ningún pago.');
    }
    const complement = await this.stampComplement(tenantId, userId, dto, header, account, lines);
    return {
      id: header.id,
      folio: header.folio,
      amount: roundDebtMoney(paid.reduce((total, row) => total + row.amount, 0)),
      orders: paid,
      failure,
      complement,
    };
  }

  /** El dinero ya quedó registrado: si el complemento falla, se avisa y se genera desde la orden. */
  private async stampComplement(
    tenantId: string,
    userId: string,
    dto: CreateReceivablePaymentDto,
    header: ReceivablePayment,
    account: BankAccount | null,
    lines: ComplementPaymentLine[],
  ): Promise<{ status: ReceivableComplementStatus; message: string | null; invoice_ids: string[] }> {
    let status: ReceivableComplementStatus;
    let message: string | null = null;
    let invoiceIds: string[] = [];
    try {
      const result = await this.complements.stamp(
        tenantId,
        userId,
        header.folio,
        [
          {
            paymentDate: dto.payment_date,
            paymentMethod: dto.payment_method,
            reference: dto.reference_number?.trim() || null,
            currency: 'MXN',
            exchangeRate: null,
            depositAccount: account ? { number: account.account_number, bankRfc: account.bank_rfc } : null,
            lines,
          },
        ],
        { receivable_payment_id: header.id },
      );
      invoiceIds = result.stamped.map((item) => item.invoice.id);
      status = result.failed.length ? 'failed' : result.stamped.length ? 'stamped' : 'none';
      if (result.failed.length) message = [...new Set(result.failed.map((item) => item.reason))].join(' ');
    } catch (error) {
      status = 'failed';
      message = error instanceof Error ? error.message : 'No se pudo timbrar el complemento de pago';
      this.logger.error(`Complemento ${header.folio}: ${message}`);
    }
    message = message?.slice(0, 500) ?? null;
    await this.dataSource
      .getRepository(ReceivablePayment)
      .update({ id: header.id }, { complement_status: status, complement_message: message });
    return { status, message, invoice_ids: invoiceIds };
  }

  private async account(tenantId: string, dto: CreateReceivablePaymentDto, fiscalId: string): Promise<BankAccount | null> {
    if (!dto.bank_account_id || dto.payment_method === PosSalePaymentMethod.CASH) return null;
    const account = await this.dataSource
      .getRepository(BankAccount)
      .findOne({ where: { id: dto.bank_account_id, tenant_id: tenantId, is_active: true } });
    if (!account) throw new BadRequestException('La cuenta de depósito ya no está activa.');
    if (account.fiscal_configuration_id !== fiscalId) {
      throw new BadRequestException('La cuenta de depósito es de otra razón social.');
    }
    return account;
  }

  private async createHeader(tenantId: string, userId: string, bankAccountId: string | null, companyId: string): Promise<ReceivablePayment> {
    const repo = this.dataSource.getRepository(ReceivablePayment);
    const scope = await companyFolioScope(this.dataSource, tenantId, companyId);
    const folio = await nextFolio(this.dataSource, 'acc_receivable_payments', tenantId, 'PAG', scope, 5);
    return repo.save(repo.create({ id: uuidv4(), tenant_id: tenantId, folio, bank_account_id: bankAccountId, created_by: userId }));
  }

  /** Un pago a la vez por organización: evita cobrar dos veces y repetir folio. */
  private async exclusive<T>(tenantId: string, action: () => Promise<T>): Promise<T> {
    const runner = this.dataSource.createQueryRunner();
    const key = `receivables:${tenantId}`;
    try {
      const [row] = await runner.query('SELECT GET_LOCK(?, 15) AS free', [key]);
      if (Number(row?.free) !== 1) {
        throw new BadRequestException('Se está registrando otro pago. Intenta de nuevo en unos segundos.');
      }
      try {
        return await action();
      } finally {
        await runner.query('SELECT RELEASE_LOCK(?)', [key]);
      }
    } finally {
      await runner.release();
    }
  }
}
