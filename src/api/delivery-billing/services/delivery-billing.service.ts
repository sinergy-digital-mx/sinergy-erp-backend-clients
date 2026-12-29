import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { classIsCredit, classIsPublic, classUsesRemission } from '../../../entities/customers/customer-billing-class';
import { Customer } from '../../../entities/customers/customer.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { isOnTruckStatus, isReadyToShipStatus } from '../../sales-orders/sales-order-desk-status';
import { deliveryFolio, openRedelivery } from '../../sales-orders/utils/current-delivery.util';
import { OrderDocumentService } from '../../sales-orders/services/order-document.service';
import { RemissionService } from '../../sales-orders/services/remission.service';
import { SalesOrderInvoicingService } from '../../sales-orders/services/sales-order-invoicing.service';
import { buildOrdersInvoice, isPublicCustomer, missingFiscalData } from '../../sales-orders/utils/orders-invoice.util';
import { CreateOrderDocumentDto, QueryDeliveryBillingDto, UpdateDocumentSeriesDto } from '../dto/delivery-billing.dto';
import {
  BillingDocument,
  currentDocument,
  documentFolio,
  isInvoiceKind,
  loadOrderBalances,
  loadOrderDocuments,
  orderTerms,
} from '../utils/order-documents.util';
import { buildDriverSheet, renderSheet } from '../utils/driver-sheets-pdf.util';

export const DELIVERY_BILLING_EVENT = 'delivery-billing:changed';

const ORDERS_SQL = `
  SELECT sh.id AS shipping_id, sh.folio AS shipping_folio, DATE_FORMAT(sh.shipping_date, '%Y-%m-%d') AS shipping_date,
         sh.status AS shipping_status, t.name AS truck_name, t.placa AS truck_placa, b.code AS branch_name,
         COALESCE(NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), ''), u.email, sh.external_carrier_name) AS driver_name,
         (SELECT ps.name FROM planner_shipments ps WHERE ps.shipping_id = sh.id LIMIT 1) AS planner_name,
         st.stop_sequence, st.redelivery_id, st.redelivery_number, so.id, so.folio, so.general_status, so.corroborated_at, so.total, so.currency, so.is_credit,
         so.fiscal_configuration_id, so.delivery_document, so.delivery_payment, so.advance_invoice_id,
         c.id AS customer_id, c.name AS customer_first, c.lastname AS customer_last, c.company_name, c.fiscal_rfc,
         c.fiscal_razon_social, c.fiscal_postal_code, c.fiscal_regimen, c.credit_enabled, c.billing_class, c.uses_remissions, r.name AS route_name,
         EXISTS (SELECT 1 FROM inv_s_sales_order_details d WHERE d.sales_order_id = so.id AND d.quantity <= 0) AS to_weigh
    FROM shippings sh
    JOIN shipping_stops st ON st.shipping_id = sh.id
    JOIN inv_s_sales_orders so ON so.id = st.sales_order_id
    LEFT JOIN customers c ON c.id = so.customer_id
    LEFT JOIN logistics_routes r ON r.id = c.default_route_id
    LEFT JOIN trucks t ON t.id = sh.truck_id
    LEFT JOIN users u ON u.id = sh.driver_id
    LEFT JOIN billing_branches b ON b.id = sh.origin_billing_branch_id
   WHERE sh.tenant_id = ?`;

/** Facturación antes de salir: cada orden del envío queda con factura, remisión o notificación. */
@Injectable()
export class DeliveryBillingService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly rules: ControlDeskSettingsService,
    private readonly documents: OrderDocumentService,
    private readonly invoicing: SalesOrderInvoicingService,
    private readonly invoices: ElectronicInvoiceService,
    private readonly remissions: RemissionService,
    private readonly realtime: RealtimeGateway,
  ) {}

  /** Envíos del rango, por salir o en ruta, con sus órdenes. */
  async list(tenantId: string, query: QueryDeliveryBillingDto) {
    await this.assertEnabled(tenantId);
    const params: unknown[] = [tenantId, query.from.slice(0, 10), query.to.slice(0, 10)];
    let where = ` AND sh.status IN ('Creado', 'En Ruta', 'Completado') AND sh.shipping_date BETWEEN ? AND ?`;
    if (query.billing_branch_id) {
      where += ' AND sh.origin_billing_branch_id = ?';
      params.push(query.billing_branch_id);
    }
    return { shipments: await this.shipments(tenantId, where, params) };
  }

  private async shipments(tenantId: string, where: string, params: unknown[]) {
    const rows: any[] = await this.dataSource.query(
      `${ORDERS_SQL}${where} ORDER BY sh.shipping_date, sh.created_at, st.stop_sequence`,
      params,
    );
    const ids = [...new Set(rows.map((row) => row.id))];
    const [documents, balances] = await Promise.all([
      loadOrderDocuments(this.dataSource, tenantId, ids),
      loadOrderBalances(this.dataSource, tenantId, ids),
    ]);
    const byShipping = new Map<string, any[]>();
    for (const row of rows) byShipping.set(row.shipping_id, [...(byShipping.get(row.shipping_id) ?? []), row]);
    return [...byShipping.values()].map((list) => {
      const [first] = list;
      const orders = list.map((row) => {
        const document = currentDocument(documents.get(row.id), row.redelivery_id);
        const person = [row.customer_first, row.customer_last].filter(Boolean).join(' ').trim();
        const terms = orderTerms(row, classIsCredit(row.billing_class, Number(row.credit_enabled) === 1));
        const usesRemission = row.billing_class ? classUsesRemission(row.billing_class) : Number(row.uses_remissions) === 1;
        return {
          id: row.id as string,
          folio: deliveryFolio(row.folio as string, row.redelivery_number),
          /** Reposición: sale con N, no con otra factura. */
          is_redelivery: !!row.redelivery_id,
          sequence: Number(row.stop_sequence),
          fiscal_configuration_id: row.fiscal_configuration_id as string | null,
          customer_name: row.company_name?.trim() || person || 'Cliente',
          fiscal_name: row.fiscal_razon_social?.trim() || null,
          status: row.general_status as string,
          /** Armada y confirmada: Facturación ya puede trabajar con ella. */
          assembled: !!row.corroborated_at || isReadyToShipStatus(row.general_status) || isOnTruckStatus(row.general_status),
          to_weigh: Number(row.to_weigh) === 1,
          total: Number(row.total) || 0,
          balance: balances.get(row.id) ?? 0,
          currency: row.currency || 'MXN',
          /** Con qué trabaja el cliente. null = sin clasificar. */
          billing_class: row.billing_class ?? null,
          suggested: {
            document: suggestedDocument(row.delivery_document, usesRemission),
            as_public: isPublicCustomer(row) || classIsPublic(row.billing_class),
            payment: row.delivery_payment || (terms === 'credit' ? 'credit' : 'cash'),
          },
          missing_fiscal: missingFiscalData(row),
          /** Su RFC es el de público en general: no se le puede facturar de otra forma. */
          public_customer: isPublicCustomer(row),
          has_advance: !!row.advance_invoice_id,
          document,
          /** La remisión que ya se facturó sigue en el historial. */
          documents: documents.get(row.id) ?? [],
        };
      });
      const ready = orders.filter((order) => order.document).length;
      return {
        id: first.shipping_id as string,
        folio: first.shipping_folio as string | null,
        date: first.shipping_date as string,
        status: first.shipping_status as string,
        driver_name: first.driver_name as string | null,
        unit: [first.truck_name, first.truck_placa].filter(Boolean).join(' · ') || null,
        branch_name: first.branch_name as string | null,
        route: first.planner_name || [...new Set(list.map((row) => row.route_name).filter(Boolean))].join(', ') || null,
        ready,
        total: orders.length,
        orders,
      };
    });
  }

  /** Un documento a la vez por orden: dos personas o un doble clic no facturan dos veces. */
  async create(tenantId: string, userId: string, orderId: string, dto: CreateOrderDocumentDto) {
    await this.assertEnabled(tenantId);
    const runner = this.dataSource.createQueryRunner();
    const key = `order-billing:${orderId}`;
    try {
      const [row] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [key]);
      if (Number(row?.free) !== 1) {
        throw new BadRequestException('El documento de esta orden ya se está generando. Espera un momento.');
      }
      try {
        return await this.createDocument(tenantId, userId, orderId, dto);
      } finally {
        await runner.query('SELECT RELEASE_LOCK(?)', [key]);
      }
    } finally {
      await runner.release();
    }
  }

  private async createDocument(tenantId: string, userId: string, orderId: string, dto: CreateOrderDocumentDto) {
    const order = await this.dataSource.getRepository(SalesOrder).findOne({
      where: { id: orderId, tenant_id: tenantId },
      relations: {
        customer: true,
        fiscal_configuration: true,
        billing_branch: true,
        warehouse: { billing_branch: true },
        line_items: { product: true, product_uom: { uom: true } },
      },
    });
    if (!order) throw new NotFoundException('Orden de venta no encontrada');
    if (order.general_status === 'Cancelada') throw new BadRequestException(`${order.folio} está cancelada.`);
    if (!order.corroborated_at && !isReadyToShipStatus(order.general_status) && !isOnTruckStatus(order.general_status)) {
      throw new BadRequestException(`${order.folio} todavía se está armando. Mesa de control debe confirmarla primero.`);
    }
    if ((order.line_items ?? []).some((line) => !(Number(line.quantity) > 0))) {
      throw new BadRequestException(`${order.folio} tiene productos por pesar. Captura los kilos antes de facturar.`);
    }
    const existing = (await loadOrderDocuments(this.dataSource, tenantId, [order.id])).get(order.id) ?? [];
    const redelivery = dto.document === 'notice' ? await openRedelivery(this.dataSource.manager, order.id) : null;
    if (redelivery) {
      const own = existing.find((document) => document.redelivery_id === redelivery.id);
      if (own) throw new BadRequestException(`${deliveryFolio(order.folio, redelivery.number)} ya tiene ${own.folio}.`);
      const { folio } = await this.documents.create(tenantId, userId, order.id, 'N', dto.payment === 'cash', redelivery.id);
      this.changed(tenantId);
      return { folio, invoice_id: null };
    }
    const invoice = existing.find((document) => isInvoiceKind(document.kind));
    if (invoice) throw new BadRequestException(`${order.folio} ya tiene factura (${invoice.folio}).`);
    const collectsCash = dto.payment === 'cash';
    if (collectsCash && (order.currency || 'MXN') !== 'MXN') {
      throw new BadRequestException('El chofer solo cobra en efectivo órdenes en pesos.');
    }

    if (dto.document !== 'invoice') {
      const current = currentDocument(existing);
      if (current) throw new BadRequestException(`${order.folio} ya tiene ${current.folio}.`);
      const { folio } = await this.documents.create(
        tenantId,
        userId,
        order.id,
        dto.document === 'remission' ? 'RE' : 'N',
        collectsCash,
      );
      this.changed(tenantId);
      return { folio, invoice_id: null };
    }

    if ((order.currency || 'MXN') !== 'MXN') {
      throw new BadRequestException(`${order.folio} está en dólares. Factúrala desde la orden.`);
    }
    if (!order.customer) throw new BadRequestException('La orden no tiene cliente.');
    // Efectivo y transferencia se pagan hoy (PUE); lo demás se cobra después y lleva complemento (PPD).
    const paidNow = dto.payment === 'cash' || dto.payment === 'transfer';
    const built = buildOrdersInvoice({
      orders: [order],
      customer: order.customer,
      serie: 'CN',
      uso_cfdi: dto.uso_cfdi || 'G01',
      regimen_fiscal: dto.regimen_fiscal,
      as_public: dto.as_public ?? classIsPublic(order.customer.billing_class),
      metodo_pago: paidNow ? 'PUE' : 'PPD',
      forma_pago: dto.payment === 'cash' ? '01' : dto.payment === 'transfer' ? '03' : undefined,
    });
    const stamped = await this.invoicing.stampInvoice(
      order.id,
      tenantId,
      userId,
      { xml: built.xml, tipo_comprobante: 'I' },
      { terms: dto.payment === 'credit' ? 'credit' : 'cash', collectsCash },
    );
    if (dto.regimen_fiscal && !order.customer.fiscal_regimen) {
      await this.dataSource.getRepository(Customer).update({ id: order.customer.id, tenant_id: tenantId }, { fiscal_regimen: dto.regimen_fiscal });
    }
    this.changed(tenantId);
    return { folio: `${stamped.series}-${stamped.folio}`, invoice_id: stamped.id };
  }

  /** Remisión o notificación hecha por error. Las facturas se cancelan ante el SAT desde la orden. */
  async cancel(tenantId: string, userId: string, documentId: string): Promise<{ cancelled: true }> {
    const [document] = await this.dataSource.query(
      `SELECT id, kind, number, sales_order_id FROM order_documents WHERE id = ? AND tenant_id = ? AND cancelled_at IS NULL`,
      [documentId, tenantId],
    );
    if (!document) throw new NotFoundException('Documento no encontrado');
    if (isInvoiceKind(document.kind)) throw new BadRequestException('Una factura se cancela desde la orden de venta.');
    const [trip] = await this.dataSource.query(
      `SELECT sh.folio FROM shipping_documents sd JOIN shippings sh ON sh.id = sd.shipping_id
        WHERE sd.sales_order_id = ? AND sd.folio = ? LIMIT 1`,
      [document.sales_order_id, documentFolio(document.kind, Number(document.number))],
    );
    if (trip) throw new BadRequestException(`Ya salió con el chofer en ${trip.folio ?? 'un viaje'}. No se puede cancelar.`);
    await this.dataSource.query(`UPDATE order_documents SET cancelled_at = NOW(), cancelled_by = ? WHERE id = ?`, [userId, documentId]);
    this.changed(tenantId);
    return { cancelled: true };
  }

  async series(tenantId: string) {
    await this.assertEnabled(tenantId);
    return this.documents.series(tenantId);
  }

  async updateSeries(tenantId: string, dto: UpdateDocumentSeriesDto) {
    await this.assertEnabled(tenantId);
    await this.documents.setNext(tenantId, dto.kind, dto.next_number, dto.fiscal_configuration_id);
    return this.documents.series(tenantId);
  }

  /** PDF del documento que acompaña la orden. Con el envío, el de esa entrega (una reposición lleva su N). */
  async documentPdf(tenantId: string, orderId: string, shippingId?: string): Promise<{ buffer: Buffer; fileName: string }> {
    const documents = (await loadOrderDocuments(this.dataSource, tenantId, [orderId])).get(orderId);
    const [stop]: Array<{ redelivery_id: string | null }> = shippingId
      ? await this.dataSource.query(
          `SELECT redelivery_id FROM shipping_stops WHERE tenant_id = ? AND shipping_id = ? AND sales_order_id = ? LIMIT 1`,
          [tenantId, shippingId, orderId],
        )
      : [];
    const document = currentDocument(documents, stop?.redelivery_id);
    if (!document) throw new NotFoundException('La orden todavía no tiene documento.');
    if (document.electronic_invoice_id) {
      return {
        buffer: await this.invoices.readPdfBuffer(document.electronic_invoice_id, tenantId),
        fileName: `${document.folio}.pdf`,
      };
    }
    return this.remissions.documentPdf(tenantId, orderId, document.folio, document.redelivery_id);
  }

  /** Hoja que se lleva el chofer, engrapada con sus facturas y remisiones. */
  async driverSheet(tenantId: string, shippingId: string): Promise<{ buffer: Buffer; fileName: string }> {
    await this.assertEnabled(tenantId);
    const [shipment] = await this.shipments(tenantId, ' AND sh.id = ?', [tenantId, shippingId]);
    if (!shipment) throw new NotFoundException('Envío no encontrado');
    const pending = shipment.orders.filter((order) => !order.document);
    if (pending.length) {
      throw new BadRequestException(`Falta factura o remisión de: ${pending.map((order) => order.folio).join(', ')}.`);
    }
    // Ya en ruta, el importe es el que se imprimió al salir.
    const printed: any[] = await this.dataSource.query(
      `SELECT sales_order_id, amount_due FROM shipping_documents WHERE shipping_id = ? AND tenant_id = ?`,
      [shippingId, tenantId],
    );
    const due = new Map(printed.map((row) => [row.sales_order_id, Number(row.amount_due)]));
    const buffer = await renderSheet(
      buildDriverSheet({
        ...shipment,
        rows: shipment.orders.map((order) => ({
          order: order.folio,
          customer: order.customer_name,
          folio: order.document!.folio,
          kind: order.document!.kind,
          cash: order.document!.collects_cash ? due.get(order.id) ?? order.balance : 0,
        })),
      }),
    );
    return { buffer, fileName: `Hoja-${shipment.folio ?? 'envio'}.pdf` };
  }

  private async assertEnabled(tenantId: string): Promise<void> {
    const { billing_before_departure } = await this.rules.get(tenantId);
    if (!billing_before_departure) {
      throw new ForbiddenException('Facturación antes de salir no está activa en esta organización.');
    }
  }

  private changed(tenantId: string): void {
    this.realtime.emitToTenant(tenantId, DELIVERY_BILLING_EVENT, {});
  }
}

function suggestedDocument(onOrder: string | null, usesRemissions: boolean): BillingDocument {
  if (onOrder === 'invoice' || onOrder === 'remission') return onOrder;
  return usesRemissions ? 'remission' : 'invoice';
}
