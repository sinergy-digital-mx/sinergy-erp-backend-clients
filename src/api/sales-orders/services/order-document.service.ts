import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Customer } from '../../../entities/customers/customer.entity';
import { ElectronicInvoice } from '../../../entities/electronic-invoicing/electronic-invoice.entity';
import { ORDER_DOCUMENT_KINDS, OrderDocumentKind } from '../../../entities/sales-orders/order-document.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { folioCompanies, foliosPerCompany } from '../../billing/utils/company-folio.util';
import {
  BillingTerms,
  currentDocument,
  documentFolio,
  invoiceKind,
  loadOrderDocuments,
  orderTerms,
  withSeriesAndFolio,
} from '../../delivery-billing/utils/order-documents.util';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';

export interface StampNumberedInput {
  orders: SalesOrder[];
  customer: Customer | null;
  xml: string;
  series: string | null | undefined;
  folio: string;
  /** Lo que eligió Facturación; si falta se deduce de la orden y del cliente. */
  terms?: BillingTerms;
  collectsCash?: boolean;
}

export type DocumentSeries = Record<OrderDocumentKind, number> & {
  companies?: Array<Record<OrderDocumentKind, number> & { id: string; name: string }>;
};

export interface StampNumbered {
  xml: string;
  series: string | undefined;
  folio: string;
}

const REMISSIONS_WITHOUT_FOLIO_SQL = `
  SELECT so.id, so.fiscal_configuration_id AS company_id FROM inv_s_sales_orders so
   WHERE so.tenant_id = ? AND so.id IN (?)
     AND (so.general_status IN ('Surtida', 'Entregada') OR EXISTS (
       SELECT 1 FROM shipping_stops st JOIN shippings sh ON sh.id = st.shipping_id
        WHERE st.sales_order_id = so.id AND sh.status IN ('En Ruta', 'Completado')))
     AND so.general_status <> 'Cancelada'
     AND NOT EXISTS (SELECT 1 FROM order_documents d WHERE d.sales_order_id = so.id AND d.cancelled_at IS NULL AND d.redelivery_id IS NULL)
   ORDER BY so.created_at, so.folio`;

/**
 * Folios RE, CN, CR y N. Cada serie lleva su consecutivo, de la organización o de cada razón social
 * (`folio_settings`); solo avanza si el documento se generó.
 */
@Injectable()
export class OrderDocumentService {
  private readonly logger = new Logger(OrderDocumentService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly settings: ControlDeskSettingsService,
  ) {}

  /** Timbra con la serie CN o CR. Si la empresa no usa Facturación antes de salir, timbra como siempre. */
  async stampNumbered(
    tenantId: string,
    userId: string | null,
    input: StampNumberedInput,
    stamp: (data: StampNumbered) => Promise<ElectronicInvoice>,
  ): Promise<ElectronicInvoice> {
    const { billing_before_departure } = await this.settings.get(tenantId);
    if (!billing_before_departure) {
      return stamp({ xml: input.xml, series: input.series ?? undefined, folio: input.folio });
    }
    const terms = input.terms ?? orderTerms(input.orders[0], !!input.customer?.credit_enabled);
    const kind = invoiceKind(input.xml, terms);
    return this.numbered(tenantId, kind, input.orders[0].id, async (number) => {
      const folio = String(number);
      const invoice = await stamp({ xml: withSeriesAndFolio(input.xml, kind, folio), series: kind, folio });
      return {
        result: invoice,
        rows: input.orders.map((order) => ({
          orderId: order.id,
          invoiceId: invoice.id,
          collectsCash: input.collectsCash ?? order.delivery_payment === 'cash',
        })),
        userId,
      };
    });
  }

  /** Remisión o notificación: no pasa por el SAT. */
  async create(
    tenantId: string,
    userId: string,
    orderId: string,
    kind: 'RE' | 'N',
    collectsCash: boolean,
    redeliveryId: string | null = null,
  ): Promise<{ folio: string }> {
    return this.numbered(tenantId, kind, orderId, async (number) => ({
      result: { folio: documentFolio(kind, number) },
      rows: [{ orderId, invoiceId: null, collectsCash, redeliveryId }],
      userId,
    }));
  }

  /** La reposición sale con su propia N; el chofer cobra el saldo solo si la orden se cobra en efectivo. */
  async createForRedelivery(tenantId: string, userId: string, orderId: string, redeliveryId: string): Promise<void> {
    if (!(await this.usesFolios(tenantId))) return;
    const documents = (await loadOrderDocuments(this.dataSource, tenantId, [orderId])).get(orderId) ?? [];
    if (documents.some((document) => document.redelivery_id === redeliveryId)) return;
    await this.create(tenantId, userId, orderId, 'N', !!currentDocument(documents)?.collects_cash, redeliveryId);
  }

  async usesFolios(tenantId: string): Promise<boolean> {
    return (await this.settings.get(tenantId)).billing_before_departure;
  }

  /**
   * Da folio RE, del más viejo al más nuevo, a las ventas sin documento que ya se entregaron o van en ruta.
   * Las que siguen preparándose no: Facturación todavía elige factura o remisión. Quien llama descarta las facturadas.
   */
  async numberRemissions(tenantId: string, orderIds: string[]): Promise<number> {
    if (!orderIds.length || !(await this.usesFolios(tenantId))) return 0;
    const pending = (query: Pick<DataSource, 'query'>): Promise<Array<{ id: string; company_id: string | null }>> =>
      query.query(REMISSIONS_WITHOUT_FOLIO_SQL, [tenantId, orderIds]);
    if (!(await pending(this.dataSource)).length) return 0;
    return this.exclusive(tenantId, 'RE', async (query) => {
      const orders = await pending(query);
      if (!orders.length) return 0;
      const perCompany = await foliosPerCompany(query, tenantId);
      const groups = new Map<string, string[]>();
      for (const order of orders) {
        const company = (perCompany && order.company_id) || '';
        groups.set(company, [...(groups.get(company) ?? []), order.id]);
      }
      for (const [company, ids] of groups) {
        const first = await this.next(query, tenantId, 'RE', company);
        await query.query(
          `INSERT INTO order_documents (id, tenant_id, fiscal_configuration_id, sales_order_id, kind, number, collects_cash) VALUES ?`,
          [ids.map((id, index) => [uuidv4(), tenantId, company || null, id, 'RE', first + index, 0])],
        );
        await this.saveNext(query, tenantId, 'RE', company, first + ids.length);
      }
      return orders.length;
    });
  }

  /** Siguiente número de cada serie. Con folios por razón social, `companies` trae los de cada una. */
  async series(tenantId: string): Promise<DocumentSeries> {
    if (!(await foliosPerCompany(this.dataSource, tenantId))) return this.seriesOf(tenantId, '');
    const companies = await Promise.all(
      (await folioCompanies(this.dataSource, tenantId)).map(async ({ id, razon_social }) => ({
        id,
        name: razon_social,
        ...(await this.seriesOf(tenantId, id)),
      })),
    );
    return { ...(await this.seriesOf(tenantId, '')), companies };
  }

  private async seriesOf(tenantId: string, company: string): Promise<Record<OrderDocumentKind, number>> {
    const entries = await Promise.all(
      ORDER_DOCUMENT_KINDS.map(async (kind) => [kind, await this.next(this.dataSource, tenantId, kind, company)] as const),
    );
    return Object.fromEntries(entries) as Record<OrderDocumentKind, number>;
  }

  /** Continúa el consecutivo del sistema anterior. Nunca hacia atrás de lo ya usado. */
  async setNext(tenantId: string, kind: OrderDocumentKind, nextNumber: number, companyId?: string): Promise<void> {
    let company = '';
    if (await foliosPerCompany(this.dataSource, tenantId)) {
      const own = (await folioCompanies(this.dataSource, tenantId)).find((item) => item.id === companyId);
      if (!own) throw new BadRequestException('Elige la razón social de estos folios.');
      company = own.id;
    }
    await this.exclusive(tenantId, kind, async (query) => {
      const used = await this.lastUsed(query, tenantId, kind, company);
      if (nextNumber <= used) {
        throw new BadRequestException(`Ya existe ${documentFolio(kind, used)}. El siguiente debe ser mayor.`);
      }
      await this.saveNext(query, tenantId, kind, company, nextNumber);
    });
  }

  private numbered<T>(
    tenantId: string,
    kind: OrderDocumentKind,
    orderId: string,
    action: (number: number) => Promise<{
      result: T;
      rows: Array<{ orderId: string; invoiceId: string | null; collectsCash: boolean; redeliveryId?: string | null }>;
      userId: string | null;
    }>,
  ): Promise<T> {
    return this.exclusive(tenantId, kind, async (query) => {
      const company = await this.companyOf(query, tenantId, orderId);
      const number = await this.next(query, tenantId, kind, company);
      const { result, rows, userId } = await action(number);
      await this.saveNext(query, tenantId, kind, company, number + 1);
      try {
        for (const row of rows) {
          await query.query(
            `INSERT INTO order_documents (id, tenant_id, fiscal_configuration_id, sales_order_id, kind, number, electronic_invoice_id, collects_cash, redelivery_id, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [uuidv4(), tenantId, company || null, row.orderId, kind, number, row.invoiceId, row.collectsCash ? 1 : 0, row.redeliveryId ?? null, userId],
          );
        }
      } catch (error) {
        // Ya timbrada ante el SAT: no se pierde, sigue contando como factura de la orden.
        this.logger.error(`${documentFolio(kind, number)}: ${(error as Error).message}`);
        if (!rows.some((row) => row.invoiceId)) throw error;
      }
      return result;
    });
  }

  /** Razón social cuyo consecutivo usa la orden. '' = el de la organización. */
  private async companyOf(query: Pick<DataSource, 'query'>, tenantId: string, orderId: string): Promise<string> {
    if (!(await foliosPerCompany(query, tenantId))) return '';
    const [order] = await query.query(`SELECT fiscal_configuration_id AS company_id FROM inv_s_sales_orders WHERE id = ? AND tenant_id = ?`, [
      orderId,
      tenantId,
    ]);
    return order?.company_id ?? '';
  }

  private async next(query: Pick<DataSource, 'query'>, tenantId: string, kind: OrderDocumentKind, company: string): Promise<number> {
    const [row] = await query.query(
      `SELECT next_number AS next FROM order_document_series WHERE tenant_id = ? AND kind = ? AND scope = ?`,
      [tenantId, kind, company],
    );
    return Math.max(Number(row?.next ?? 1), (await this.lastUsed(query, tenantId, kind, company)) + 1);
  }

  /** Los documentos de antes de separar los folios cuentan para la razón social de su orden. */
  private async lastUsed(query: Pick<DataSource, 'query'>, tenantId: string, kind: OrderDocumentKind, company: string): Promise<number> {
    const [row] = company
      ? await query.query(
          `SELECT MAX(d.number) AS last FROM order_documents d JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
            WHERE d.tenant_id = ? AND d.kind = ? AND COALESCE(d.fiscal_configuration_id, so.fiscal_configuration_id) = ?`,
          [tenantId, kind, company],
        )
      : await query.query(`SELECT MAX(number) AS last FROM order_documents WHERE tenant_id = ? AND kind = ?`, [tenantId, kind]);
    return Number(row?.last ?? 0);
  }

  private saveNext(query: Pick<DataSource, 'query'>, tenantId: string, kind: OrderDocumentKind, company: string, next: number) {
    return query.query(
      `INSERT INTO order_document_series (tenant_id, kind, scope, next_number) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE next_number = VALUES(next_number)`,
      [tenantId, kind, company, next],
    );
  }

  /** Un documento a la vez por serie: dos personas no toman el mismo número. */
  private async exclusive<T>(
    tenantId: string,
    kind: OrderDocumentKind,
    action: (query: Pick<DataSource, 'query'>) => Promise<T>,
  ): Promise<T> {
    const runner = this.dataSource.createQueryRunner();
    const key = `odoc:${tenantId}:${kind}`;
    try {
      const [row] = await runner.query('SELECT GET_LOCK(?, 30) AS free', [key]);
      if (Number(row?.free) !== 1) {
        throw new BadRequestException('Se está generando otro documento de la misma serie. Intenta de nuevo.');
      }
      try {
        return await action(runner as unknown as Pick<DataSource, 'query'>);
      } finally {
        await runner.query('SELECT RELEASE_LOCK(?)', [key]);
      }
    } finally {
      await runner.release();
    }
  }
}
