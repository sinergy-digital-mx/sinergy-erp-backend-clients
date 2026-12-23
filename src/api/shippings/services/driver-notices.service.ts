import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  DriverNoticeKind,
  ShippingDriverNotice,
} from '../../../entities/logistics/shipping-driver-notice.entity';
import { RealtimeGateway } from '../../realtime/realtime.gateway';

/** Evento en vivo: el chofer tiene un aviso nuevo (el texto se pide aparte, solo lo ve él). */
export const DRIVER_NOTICE_EVENT = 'driver:notice';

export interface NewDriverNotice {
  driverId: string;
  kind: DriverNoticeKind;
  message: string;
  shippingId?: string | null;
  salesOrderId?: string | null;
  createdBy?: string | null;
}

/** Avisos al chofer cuando Logística cambia su viaje. Quedan pendientes hasta «Enterado». */
@Injectable()
export class DriverNoticesService {
  private readonly logger = new Logger(DriverNoticesService.name);

  constructor(
    @InjectRepository(ShippingDriverNotice)
    private readonly repo: Repository<ShippingDriverNotice>,
    private readonly realtime: RealtimeGateway,
  ) {}

  /** Nunca detiene el cambio de Logística: si falla, solo queda en el log. */
  async notify(tenantId: string, notice: NewDriverNotice): Promise<void> {
    try {
      await this.repo.save(
        this.repo.create({
          tenant_id: tenantId,
          driver_id: notice.driverId,
          kind: notice.kind,
          message: notice.message.slice(0, 500),
          shipping_id: notice.shippingId ?? null,
          sales_order_id: notice.salesOrderId ?? null,
          created_by: notice.createdBy ?? null,
          acknowledged_at: null,
        }),
      );
      this.realtime.emitToTenant(tenantId, DRIVER_NOTICE_EVENT, { driver_id: notice.driverId });
    } catch (err) {
      this.logger.error(`No se pudo avisar al chofer: ${(err as Error).message}`);
    }
  }

  async pending(tenantId: string, driverId: string) {
    const rows = await this.repo.find({
      where: { tenant_id: tenantId, driver_id: driverId, acknowledged_at: IsNull() },
      order: { created_at: 'DESC' },
      take: 20,
    });
    return rows.map(({ id, kind, message, shipping_id, sales_order_id, created_at }) => ({
      id,
      kind,
      message,
      shipping_id,
      sales_order_id,
      created_at,
    }));
  }

  /** Último «te quitaron esta orden» del viaje, para explicar por qué ya no se puede reportar. */
  async removedMessage(tenantId: string, driverId: string, shippingId: string): Promise<string | null> {
    const row = await this.repo.findOne({
      where: { tenant_id: tenantId, driver_id: driverId, shipping_id: shippingId, kind: 'stop_removed' },
      order: { created_at: 'DESC' },
    });
    return row?.message ?? null;
  }

  async acknowledge(tenantId: string, driverId: string, id: string): Promise<{ ok: true }> {
    const result = await this.repo.update(
      { id, tenant_id: tenantId, driver_id: driverId },
      { acknowledged_at: new Date() },
    );
    if (!result.affected) throw new NotFoundException('Aviso no encontrado');
    return { ok: true };
  }
}
