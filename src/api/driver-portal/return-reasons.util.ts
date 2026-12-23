import { BadRequestException } from '@nestjs/common';
import type { StopDeliveryReason } from '../../entities/logistics/shipping-stop.entity';
import { SalesOrderDetail } from '../../entities/sales-orders/sales-order-detail.entity';
import { toQty } from '../shippings/services/shipping-delivery.service';
import { ReportDeliveryDto } from './dto/report-delivery.dto';

export interface ReturnReason {
  reason: StopDeliveryReason;
  notes: string | null;
}

/**
 * Motivo de cada producto que no se entregó completo. Si el producto no lo trae se usa el general
 * de la orden (así reportaban las versiones anteriores de la app). «Otro» siempre pide nota.
 */
export function resolveReturnReasons(
  dto: ReportDeliveryDto,
  details: Pick<SalesOrderDetail, 'id' | 'quantity' | 'product'>[],
  delivered: Map<string, number>,
): Map<string, ReturnReason> {
  const input = new Map((dto.lines ?? []).map((line) => [line.sales_order_detail_id, line]));
  const result = new Map<string, ReturnReason>();
  for (const detail of details) {
    if (toQty(toQty(detail.quantity) - (delivered.get(detail.id) ?? 0)) <= 0) continue;
    const line = input.get(detail.id);
    const reason = line?.reason ?? dto.reason ?? null;
    const name = detail.product?.name ?? 'un producto';
    if (!reason) throw new BadRequestException(`Indica por qué no se entregó completo: ${name}`);
    const notes = line?.notes?.trim() || null;
    if (reason === 'other' && !notes && !dto.notes?.trim()) {
      throw new BadRequestException(`Escribe el motivo de ${name}`);
    }
    result.set(detail.id, { reason, notes });
  }
  return result;
}
