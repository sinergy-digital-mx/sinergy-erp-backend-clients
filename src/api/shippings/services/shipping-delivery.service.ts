import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Shipping } from '../../../entities/logistics/shipping.entity';
import {
  ShippingStop,
  StopDeliveryReason,
  StopDeliveryStatus,
} from '../../../entities/logistics/shipping-stop.entity';
import {
  ShippingStopLine,
  ShippingStopLinePendingAction,
} from '../../../entities/logistics/shipping-stop-line.entity';
import { applyRedelivery, deliveryFolio, redeliveriesById } from '../../sales-orders/utils/current-delivery.util';
import { SalesOrderDetail } from '../../../entities/sales-orders/sales-order-detail.entity';
import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';
import { S3Service } from '../../../common/services/s3.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';

/** Evento en vivo cuando cambia una entrega (reporte del chofer, aprobación o cierre). */
export const SHIPPING_DELIVERY_EVENT = 'shipping:delivery-changed';

export interface ShippingDeliveryProgress {
  total: number;
  /** Paradas con reporte del chofer o aprobadas. */
  reported: number;
  /** Entregadas completas o parciales (aprobado manda sobre reportado). */
  delivered: number;
  partial: number;
  not_delivered: number;
  approved: number;
  pending_approval: number;
}

export interface DeliveryLineView {
  line_id: string | null;
  sales_order_detail_id: string;
  product_id: string;
  product_name: string;
  sku: string | null;
  uom_name: string | null;
  ordered_quantity: number;
  reported_delivered_quantity: number | null;
  reported_returned_quantity: number | null;
  reported_reason: StopDeliveryReason | null;
  reported_notes: string | null;
  delivered_quantity: number | null;
  returned_good_quantity: number | null;
  returned_damaged_quantity: number | null;
  restocked_quantity: number;
  waste_status: string | null;
  /** redeliver = se repone · drop = ya no lo quiere. */
  pending_action: ShippingStopLinePendingAction | null;
  approved_reason: string | null;
  approved_notes: string | null;
}

export interface DeliveryStopView {
  id: string;
  stop_sequence: number;
  sales_order_id: string;
  folio: string | null;
  /** 1 = primera reposición (el folio ya trae -R1). */
  redelivery_number: number | null;
  order_status: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  address_summary: string | null;
  latitude: number | null;
  longitude: number | null;
  delivery_started_at: Date | null;
  delivery_receiver_name: string | null;
  delivery_status: StopDeliveryStatus | null;
  delivery_reason: StopDeliveryReason | null;
  delivery_notes: string | null;
  delivery_photo_url: string | null;
  delivery_signature_url: string | null;
  delivery_reported_at: Date | null;
  approved_status: StopDeliveryStatus | null;
  approval_notes: string | null;
  approved_at: Date | null;
  lines: DeliveryLineView[];
}

export interface DeliveryShipmentView {
  id: string;
  folio: string | null;
  shipping_date: Date;
  status: string;
  driver_id: string;
  driver_name: string | null;
  truck_id: string;
  truck_name: string | null;
  truck_placa: string | null;
  origin_billing_branch_id: string | null;
  origin_billing_branch_name: string | null;
  origin_latitude: number | null;
  origin_longitude: number | null;
  return_started_at: Date | null;
  notes: string | null;
  returned_at: Date | null;
  return_notes: string | null;
  progress: ShippingDeliveryProgress;
  stops: DeliveryStopView[];
}

export function toQty(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0;
}

function toCoord(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toQtyOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  return toQty(value);
}

/** Resultado efectivo de una parada: lo aprobado manda sobre el pre-reporte. */
export function effectiveStopStatus(stop: {
  delivery_status?: string | null;
  approved_status?: string | null;
}): StopDeliveryStatus | null {
  return (stop.approved_status || stop.delivery_status || null) as StopDeliveryStatus | null;
}

export function emptyProgress(): ShippingDeliveryProgress {
  return {
    total: 0,
    reported: 0,
    delivered: 0,
    partial: 0,
    not_delivered: 0,
    approved: 0,
    pending_approval: 0,
  };
}

/**
 * Lectura compartida de entregas por envío (Portal del chofer, Retorno de unidad, tarjetas de viaje).
 */
@Injectable()
export class ShippingDeliveryService {
  constructor(
    @InjectRepository(Shipping)
    private readonly shippingRepo: Repository<Shipping>,
    @InjectRepository(ShippingStop)
    private readonly stopRepo: Repository<ShippingStop>,
    @InjectRepository(ShippingStopLine)
    private readonly lineRepo: Repository<ShippingStopLine>,
    @InjectRepository(SalesOrderDetail)
    private readonly detailRepo: Repository<SalesOrderDetail>,
    private readonly s3: S3Service,
    private readonly realtime: RealtimeGateway,
  ) {}

  /** Avance por envío: entregadas / total, sin cargar líneas. */
  async progressByShipping(
    tenantId: string,
    shippingIds: string[],
  ): Promise<Map<string, ShippingDeliveryProgress>> {
    const result = new Map<string, ShippingDeliveryProgress>();
    if (!shippingIds.length) return result;
    const rows: Array<{
      shipping_id: string;
      delivery_status: string | null;
      approved_status: string | null;
    }> = await this.stopRepo
      .createQueryBuilder('stop')
      .select('stop.shipping_id', 'shipping_id')
      .addSelect('stop.delivery_status', 'delivery_status')
      .addSelect('stop.approved_status', 'approved_status')
      .where('stop.tenant_id = :tenantId', { tenantId })
      .andWhere('stop.shipping_id IN (:...ids)', { ids: shippingIds })
      .getRawMany();
    for (const id of shippingIds) result.set(id, emptyProgress());
    for (const row of rows) {
      const progress = result.get(row.shipping_id) ?? emptyProgress();
      this.accumulate(progress, row);
      result.set(row.shipping_id, progress);
    }
    return result;
  }

  progressFromStops(
    stops: Array<{ delivery_status?: string | null; approved_status?: string | null }>,
  ): ShippingDeliveryProgress {
    const progress = emptyProgress();
    for (const stop of stops) this.accumulate(progress, stop);
    return progress;
  }

  private accumulate(
    progress: ShippingDeliveryProgress,
    stop: { delivery_status?: string | null; approved_status?: string | null },
  ): void {
    progress.total += 1;
    const status = effectiveStopStatus(stop);
    if (status) progress.reported += 1;
    if (status === 'delivered') progress.delivered += 1;
    if (status === 'partial') {
      progress.delivered += 1;
      progress.partial += 1;
    }
    if (status === 'not_delivered') progress.not_delivered += 1;
    if (stop.approved_status) progress.approved += 1;
    else if (stop.delivery_status) progress.pending_approval += 1;
  }

  /** Envío con paradas, líneas y evidencia (URLs firmadas 15 min). */
  async getShipmentView(
    shippingId: string,
    tenantId: string,
  ): Promise<DeliveryShipmentView> {
    const shipping = await this.shippingRepo.findOne({
      where: { id: shippingId, tenant_id: tenantId },
      relations: [
        'driver',
        'truck',
        'origin_billing_branch',
        'stops',
        'stops.sales_order',
        'stops.sales_order.customer',
        'stops.customer_address',
      ],
      order: { stops: { stop_sequence: 'ASC' } },
    });
    if (!shipping) throw new NotFoundException('Envío no encontrado');

    const stops = shipping.stops ?? [];
    const stopIds = stops.map((s) => s.id);
    const orderIds = stops.map((s) => s.sales_order_id);
    const [lines, details] = await Promise.all([
      stopIds.length
        ? this.lineRepo.find({ where: { tenant_id: tenantId, shipping_stop_id: In(stopIds) } })
        : Promise.resolve([] as ShippingStopLine[]),
      orderIds.length
        ? this.detailRepo.find({
            where: { sales_order_id: In(orderIds) },
            relations: ['product', 'product_uom', 'product_uom.uom'],
            order: { created_at: 'ASC' },
          })
        : Promise.resolve([] as SalesOrderDetail[]),
    ]);

    const redeliveries = await redeliveriesById(
      this.stopRepo.manager,
      stops.map((s) => s.redelivery_id),
    );
    const stopViews: DeliveryStopView[] = [];
    for (const stop of stops) {
      const stopLines = lines.filter((l) => l.shipping_stop_id === stop.id);
      const orderDetails = applyRedelivery(
        details.filter((d) => d.sales_order_id === stop.sales_order_id),
        stop.redelivery_id ? redeliveries.get(stop.redelivery_id) ?? { lines: [] } : null,
      );
      stopViews.push(await this.buildStopView(stop, orderDetails, stopLines));
    }

    const driver = shipping.driver;
    return {
      id: shipping.id,
      folio: shipping.folio ?? null,
      shipping_date: shipping.shipping_date,
      status: shipping.status,
      driver_id: shipping.driver_id,
      driver_name: driver
        ? [driver.first_name, driver.last_name].filter(Boolean).join(' ').trim() || driver.email
        : null,
      truck_id: shipping.truck_id,
      truck_name: shipping.truck?.name ?? null,
      truck_placa: shipping.truck?.placa ?? null,
      origin_billing_branch_id: shipping.origin_billing_branch_id,
      origin_billing_branch_name: shipping.origin_billing_branch?.code ?? null,
      origin_latitude: toCoord(shipping.origin_billing_branch?.latitude),
      origin_longitude: toCoord(shipping.origin_billing_branch?.longitude),
      return_started_at: shipping.return_started_at ?? null,
      notes: shipping.notes,
      returned_at: shipping.returned_at ?? null,
      return_notes: shipping.return_notes ?? null,
      progress: this.progressFromStops(stops),
      stops: stopViews,
    };
  }

  private async buildStopView(
    stop: ShippingStop,
    details: SalesOrderDetail[],
    lines: ShippingStopLine[],
  ): Promise<DeliveryStopView> {
    const customer = stop.sales_order?.customer;
    const company = customer?.company_name?.trim() || '';
    const person = [customer?.name, customer?.lastname].filter(Boolean).join(' ').trim();
    const address = stop.customer_address;
    const lineViews: DeliveryLineView[] = details
      .filter((d) => d.product?.item_kind !== ProductItemKind.Service)
      .map((detail) => {
        const line = lines.find((l) => l.sales_order_detail_id === detail.id);
        return {
          line_id: line?.id ?? null,
          sales_order_detail_id: detail.id,
          product_id: detail.product_id,
          product_name:
            detail.custom_description?.trim() || detail.product?.name || 'Producto',
          sku: detail.product?.sku ?? null,
          uom_name: detail.product_uom?.uom?.name ?? null,
          // Aprobada: lo que llevaba ese día, aunque después haya cambiado la orden.
          ordered_quantity: toQty(stop.approved_status && line ? line.ordered_quantity : detail.quantity),
          reported_delivered_quantity: toQtyOrNull(line?.reported_delivered_quantity),
          reported_returned_quantity: toQtyOrNull(line?.reported_returned_quantity),
          reported_reason: line?.reported_reason ?? null,
          reported_notes: line?.reported_notes ?? null,
          delivered_quantity: toQtyOrNull(line?.delivered_quantity),
          returned_good_quantity: toQtyOrNull(line?.returned_good_quantity),
          returned_damaged_quantity: toQtyOrNull(line?.returned_damaged_quantity),
          restocked_quantity: toQty(line?.restocked_quantity),
          waste_status: line?.waste_status ?? null,
          pending_action: line?.pending_action ?? null,
          approved_reason: line?.approved_reason ?? null,
          approved_notes: line?.approved_notes ?? null,
        };
      });
    return {
      id: stop.id,
      stop_sequence: stop.stop_sequence,
      sales_order_id: stop.sales_order_id,
      folio: deliveryFolio(stop.sales_order?.folio ?? null, stop.redelivery_number),
      redelivery_number: stop.redelivery_number ?? null,
      order_status: stop.sales_order?.general_status ?? null,
      customer_name: (company && person ? `${company} - ${person}` : company || person) || null,
      customer_phone: customer?.phone || null,
      address_summary: address
        ? [address.street_address, address.city, address.state].filter(Boolean).join(', ')
        : null,
      latitude: stop.delivery_latitude != null ? Number(stop.delivery_latitude) : null,
      longitude: stop.delivery_longitude != null ? Number(stop.delivery_longitude) : null,
      delivery_started_at: stop.delivery_started_at ?? null,
      delivery_receiver_name: stop.delivery_receiver_name ?? null,
      delivery_status: stop.delivery_status ?? null,
      delivery_reason: stop.delivery_reason ?? null,
      delivery_notes: stop.delivery_notes ?? null,
      delivery_photo_url: await this.signedUrl(stop.delivery_photo),
      delivery_signature_url: await this.signedUrl(stop.delivery_signature),
      delivery_reported_at: stop.delivery_reported_at ?? null,
      approved_status: stop.approved_status ?? null,
      approval_notes: stop.approval_notes ?? null,
      approved_at: stop.approved_at ?? null,
      lines: lineViews,
    };
  }

  private async signedUrl(key: string | null | undefined): Promise<string | null> {
    if (!key) return null;
    return this.s3.getSignedUrl(key, 900).catch(() => null);
  }

  /** Aviso en vivo para Viajes / Retorno de unidad. */
  async emitChange(
    tenantId: string,
    shippingId: string,
    extra: Record<string, unknown> = {},
  ): Promise<void> {
    const progress = (await this.progressByShipping(tenantId, [shippingId])).get(shippingId);
    this.realtime.emitToTenant(tenantId, SHIPPING_DELIVERY_EVENT, {
      shipping_id: shippingId,
      progress,
      ...extra,
    });
  }
}
