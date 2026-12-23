import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DataSource, In, Not, Raw, Repository } from 'typeorm';
import {
  ACTIVE_SHIPPING_STATUSES,
  Shipping,
} from '../../entities/logistics/shipping.entity';
import { ShippingStop } from '../../entities/logistics/shipping-stop.entity';
import { ShippingStopLine } from '../../entities/logistics/shipping-stop-line.entity';
import { SalesOrderDetail } from '../../entities/sales-orders/sales-order-detail.entity';
import { ProductItemKind } from '../../entities/products/product-item-kind.enum';
import { S3Service } from '../../common/services/s3.service';
import {
  ShippingDeliveryService,
  toQty,
} from '../shippings/services/shipping-delivery.service';
import { DriverNoticesService } from '../shippings/services/driver-notices.service';
import { ShippingsService } from '../shippings/shippings.service';
import { isOnTruckStatus } from '../sales-orders/sales-order-desk-status';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { ReportDeliveryDto } from './dto/report-delivery.dto';
import { applyRedelivery, redeliveriesById } from '../sales-orders/utils/current-delivery.util';
import { resolveReturnReasons } from './return-reasons.util';

const MAX_EVIDENCE_BYTES = 8 * 1024 * 1024;
const QTY_EPSILON = 0.0005;

export interface EvidenceFiles {
  photo?: Express.Multer.File;
  signature?: Express.Multer.File;
}

/**
 * Portal del chofer: ve su envío asignado y pre-reporta cada entrega.
 * El pre-reporte queda pendiente hasta que un operador lo aprueba en Retorno de unidad.
 */
@Injectable()
export class DriverPortalService {
  constructor(
    @InjectRepository(Shipping)
    private readonly shippingRepo: Repository<Shipping>,
    @InjectRepository(ShippingStop)
    private readonly stopRepo: Repository<ShippingStop>,
    private readonly dataSource: DataSource,
    private readonly s3: S3Service,
    private readonly delivery: ShippingDeliveryService,
    private readonly shippings: ShippingsService,
    private readonly notices: DriverNoticesService,
  ) {}

  /** Envíos activos del chofer (Creado / En Ruta) con su avance. */
  /** Activos; con fecha, los de ese día aunque ya estén cerrados. */
  async listMyShipments(tenantId: string, userId: string, date?: string) {
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException('Fecha no válida');
    }
    const rows = await this.shippingRepo.find({
      where: {
        tenant_id: tenantId,
        driver_id: userId,
        ...(date
          ? { shipping_date: Raw((column) => `${column} = :date`, { date }), status: Not('Cancelado') }
          : { status: In([...ACTIVE_SHIPPING_STATUSES]) }),
      },
      relations: ['truck', 'origin_billing_branch'],
      order: { shipping_date: 'ASC', created_at: 'ASC' },
      take: 20,
    });
    const progress = await this.delivery.progressByShipping(
      tenantId,
      rows.map((r) => r.id),
    );
    return rows.map((row) => ({
      id: row.id,
      folio: row.folio ?? null,
      shipping_date: row.shipping_date,
      status: row.status,
      truck_name: row.truck?.name ?? null,
      truck_placa: row.truck?.placa ?? null,
      origin_billing_branch_name: row.origin_billing_branch?.code ?? null,
      progress: progress.get(row.id) ?? null,
    }));
  }

  async getMyShipment(id: string, tenantId: string, userId: string) {
    await this.assertOwnShipment(id, tenantId, userId);
    return this.delivery.getShipmentView(id, tenantId);
  }

  listNotices(tenantId: string, userId: string) {
    return this.notices.pending(tenantId, userId);
  }

  acknowledgeNotice(tenantId: string, userId: string, id: string) {
    return this.notices.acknowledge(tenantId, userId, id);
  }

  /** «Iniciar entrega». La primera pone el viaje En Ruta con las mismas reglas que Logística. */
  async startStop(shippingId: string, stopId: string, tenantId: string, userId: string) {
    const shipping = await this.assertOwnShipment(shippingId, tenantId, userId);
    this.assertActive(shipping);
    if (shipping.return_started_at) {
      throw new BadRequestException('La unidad ya está en retorno; avisa en la bodega');
    }
    const stop = await this.requireStop(shippingId, stopId, tenantId, userId);
    if (stop.approved_status) {
      throw new BadRequestException('Esta entrega ya fue aprobada por un operador');
    }
    const order = await this.dataSource.getRepository(SalesOrder).findOne({
      where: { id: stop.sales_order_id, tenant_id: tenantId },
    });
    if (!isOnTruckStatus(order?.general_status)) {
      throw new BadRequestException(
        `${order?.folio ?? 'La orden'} todavía no está cargada en la unidad. Avisa a Logística.`,
      );
    }
    if (shipping.status === 'Creado') {
      await this.shippings.updateStatus(shippingId, { status: 'En Ruta' }, tenantId, userId);
    }
    if (!stop.delivery_started_at) {
      // Si Logística la movió en este instante, la parada ya no es de este viaje y no se toca.
      const result = await this.stopRepo.update(
        { id: stopId, shipping_id: shippingId, tenant_id: tenantId },
        { delivery_started_at: new Date() },
      );
      if (!result.affected) await this.throwRemoved(shippingId, tenantId, userId);
    }
    await this.delivery.emitChange(tenantId, shippingId, {
      stop_id: stopId,
      sales_order_id: stop.sales_order_id,
      started: true,
      source: 'driver',
    });
    return this.delivery.getShipmentView(shippingId, tenantId);
  }

  /** Dejarla para después: Logística la puede volver a mover. */
  async cancelStart(shippingId: string, stopId: string, tenantId: string, userId: string) {
    this.assertActive(await this.assertOwnShipment(shippingId, tenantId, userId));
    const stop = await this.requireStop(shippingId, stopId, tenantId, userId);
    if (!stop.delivery_status && stop.delivery_started_at) {
      await this.stopRepo.update({ id: stopId, tenant_id: tenantId }, { delivery_started_at: null });
      await this.delivery.emitChange(tenantId, shippingId, { stop_id: stopId, source: 'driver' });
    }
    return this.delivery.getShipmentView(shippingId, tenantId);
  }

  private assertActive(shipping: Shipping): void {
    if (!ACTIVE_SHIPPING_STATUSES.includes(shipping.status)) {
      throw new BadRequestException(`El viaje ya está ${shipping.status}`);
    }
  }

  private async requireStop(
    shippingId: string,
    stopId: string,
    tenantId: string,
    userId: string,
  ): Promise<ShippingStop> {
    const stop = await this.stopRepo.findOne({
      where: { id: stopId, shipping_id: shippingId, tenant_id: tenantId },
    });
    if (!stop) return this.throwRemoved(shippingId, tenantId, userId);
    return stop;
  }

  /** La orden ya no va en este viaje: se explica con el aviso que dejó Logística. */
  private async throwRemoved(shippingId: string, tenantId: string, userId: string): Promise<never> {
    const message = await this.notices.removedMessage(tenantId, userId, shippingId);
    throw new NotFoundException(message ?? 'Logística quitó esta orden de tu viaje. No la entregues.');
  }

  /** Pre-reporte de una parada: resultado, motivo, cantidades y evidencia. */
  async reportStop(
    shippingId: string,
    stopId: string,
    tenantId: string,
    userId: string,
    rawPayload: unknown,
    files: EvidenceFiles,
  ) {
    const shipping = await this.assertOwnShipment(shippingId, tenantId, userId);
    this.assertActive(shipping);
    const dto = await this.parsePayload(rawPayload);

    const stop = await this.requireStop(shippingId, stopId, tenantId, userId);
    if (stop.approved_status) {
      throw new BadRequestException('Esta entrega ya fue aprobada por un operador');
    }
    const notes = dto.notes?.trim() || null;

    this.assertImage(files.photo, 'La foto');
    this.assertImage(files.signature, 'La firma');
    if (!files.photo && !files.signature && !stop.delivery_photo && !stop.delivery_signature) {
      throw new BadRequestException('Agrega una foto o la firma del cliente como evidencia');
    }

    const redelivery = stop.redelivery_id
      ? (await redeliveriesById(this.dataSource.manager, [stop.redelivery_id])).get(stop.redelivery_id) ?? { lines: [] }
      : null;
    const details = applyRedelivery(
      await this.dataSource.getRepository(SalesOrderDetail).find({
        where: { sales_order_id: stop.sales_order_id },
        relations: ['product'],
      }),
      redelivery,
    ).filter((d) => d.product?.item_kind !== ProductItemKind.Service);

    const deliveredByDetail = this.resolveDeliveredQuantities(dto, details);
    const returned = resolveReturnReasons(dto, details, deliveredByDetail);
    // Motivo de la orden: el de sus productos si todos coinciden; mezclado queda por producto.
    const reasons = [...new Set([...returned.values()].map((r) => r.reason))];
    const reason = reasons.length === 1 ? reasons[0] : null;

    const photoKey = files.photo
      ? await this.upload(tenantId, stop.id, 'delivery-photo', files.photo)
      : stop.delivery_photo;
    const signatureKey = files.signature
      ? await this.upload(tenantId, stop.id, 'delivery-signature', files.signature)
      : stop.delivery_signature;

    await this.dataSource.transaction(async (manager) => {
      // Entre que abrió la orden y la envió, Logística pudo moverla o la bodega aprobarla.
      const current = await manager.findOne(ShippingStop, {
        where: { id: stop.id, shipping_id: shippingId, tenant_id: tenantId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!current) return this.throwRemoved(shippingId, tenantId, userId);
      if (current.approved_status) {
        throw new BadRequestException('Esta entrega ya fue aprobada por un operador');
      }
      await manager.update(
        ShippingStop,
        { id: stop.id },
        {
          delivery_started_at: current.delivery_started_at ?? new Date(),
          delivery_receiver_name: dto.receiver_name?.trim() || null,
          delivery_status: dto.status,
          delivery_reason: reason,
          delivery_notes: notes,
          delivery_photo: photoKey,
          delivery_signature: signatureKey,
          delivery_reported_at: new Date(),
          delivery_reported_by: userId,
        },
      );
      const lineRepo = manager.getRepository(ShippingStopLine);
      const existing = await lineRepo.find({
        where: { tenant_id: tenantId, shipping_stop_id: stop.id },
      });
      for (const detail of details) {
        const ordered = toQty(detail.quantity);
        const delivered = deliveredByDetail.get(detail.id) ?? 0;
        const row =
          existing.find((l) => l.sales_order_detail_id === detail.id) ??
          lineRepo.create({
            tenant_id: tenantId,
            shipping_stop_id: stop.id,
            sales_order_detail_id: detail.id,
            product_id: detail.product_id,
          });
        row.ordered_quantity = ordered;
        row.reported_delivered_quantity = delivered;
        row.reported_returned_quantity = toQty(ordered - delivered);
        row.reported_reason = returned.get(detail.id)?.reason ?? null;
        row.reported_notes = returned.get(detail.id)?.notes ?? null;
        await lineRepo.save(row);
      }
      // El chofer ya está entregando: el viaje queda En Ruta.
      if (shipping.status === 'Creado') {
        await manager.update(Shipping, { id: shipping.id }, { status: 'En Ruta' });
      }
    });

    // Reemplazo de evidencia: se borra el archivo anterior.
    if (files.photo && stop.delivery_photo) {
      await this.s3.deleteFile(stop.delivery_photo).catch(() => undefined);
    }
    if (files.signature && stop.delivery_signature) {
      await this.s3.deleteFile(stop.delivery_signature).catch(() => undefined);
    }

    await this.delivery.emitChange(tenantId, shippingId, {
      stop_id: stop.id,
      sales_order_id: stop.sales_order_id,
      delivery_status: dto.status,
      source: 'driver',
    });
    return this.delivery.getShipmentView(shippingId, tenantId);
  }

  private resolveDeliveredQuantities(
    dto: ReportDeliveryDto,
    details: SalesOrderDetail[],
  ): Map<string, number> {
    const result = new Map<string, number>();
    if (dto.status === 'delivered') {
      for (const d of details) result.set(d.id, toQty(d.quantity));
      return result;
    }
    if (dto.status === 'not_delivered') {
      for (const d of details) result.set(d.id, 0);
      return result;
    }
    // Parcial: cantidades por línea.
    const input = new Map((dto.lines ?? []).map((l) => [l.sales_order_detail_id, toQty(l.delivered_quantity)]));
    let anyDelivered = false;
    let anyReturned = false;
    for (const d of details) {
      const ordered = toQty(d.quantity);
      const delivered = input.has(d.id) ? input.get(d.id)! : ordered;
      if (delivered - ordered > QTY_EPSILON) {
        throw new BadRequestException(
          `${d.product?.name ?? 'Un producto'}: no puedes entregar más de lo pedido (${ordered})`,
        );
      }
      if (delivered > QTY_EPSILON) anyDelivered = true;
      if (ordered - delivered > QTY_EPSILON) anyReturned = true;
      result.set(d.id, delivered);
    }
    if (!anyReturned) {
      throw new BadRequestException('En una entrega parcial indica qué regresa en el camión');
    }
    if (!anyDelivered) {
      throw new BadRequestException('No se entregó nada: marca la orden como no entregada');
    }
    return result;
  }

  private async parsePayload(raw: unknown): Promise<ReportDeliveryDto> {
    let data: unknown = raw;
    if (typeof raw === 'string') {
      try {
        data = JSON.parse(raw);
      } catch {
        throw new BadRequestException('Datos del reporte inválidos');
      }
    }
    const dto = plainToInstance(ReportDeliveryDto, data ?? {});
    const errors = await validate(dto);
    if (errors.length) {
      throw new BadRequestException('Datos del reporte inválidos');
    }
    return dto;
  }

  private assertImage(file: Express.Multer.File | undefined, label: string): void {
    if (!file) return;
    if (!/^image\//.test(file.mimetype || '')) {
      throw new BadRequestException(`${label} debe ser una imagen`);
    }
    if (file.size > MAX_EVIDENCE_BYTES) {
      throw new BadRequestException(`${label} pesa más de 8 MB`);
    }
  }

  private upload(
    tenantId: string,
    stopId: string,
    kind: string,
    file: Express.Multer.File,
  ): Promise<string> {
    return this.s3.uploadEntityFile(
      tenantId,
      'shipping-stops',
      stopId,
      kind,
      file.buffer,
      file.originalname || `${kind}.png`,
      file.mimetype,
    );
  }

  private async assertOwnShipment(
    id: string,
    tenantId: string,
    userId: string,
  ): Promise<Shipping> {
    const shipping = await this.shippingRepo.findOne({
      where: { id, tenant_id: tenantId },
    });
    if (!shipping) throw new NotFoundException('Envío no encontrado');
    if (shipping.driver_id !== userId) {
      throw new ForbiddenException('Este viaje ya está asignado a otro chofer');
    }
    return shipping;
  }
}
