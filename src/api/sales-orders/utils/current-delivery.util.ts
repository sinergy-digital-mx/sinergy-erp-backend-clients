import { EntityManager, In } from 'typeorm';
import { SalesOrderRedelivery } from '../../../entities/sales-orders/sales-order-redelivery.entity';
import type { SalesOrderRedeliveryLine } from '../../../entities/sales-orders/sales-order-redelivery-line.entity';

const EPSILON = 0.0005;

type DetailQuantities = {
  id: string;
  quantity: number | string;
  quantity_base_uom: number | string;
};

/** OSV-000126 → OSV-000126-R1 cuando la entrega es una reposición. */
export function deliveryFolio<T extends string | null>(folio: T, number?: number | null): T {
  return (folio && number ? `${folio}-R${number}` : folio) as T;
}

/**
 * Líneas de la entrega en curso. Sin reposición regresa las mismas; con reposición, copias solo de
 * lo que falta entregar (la orden guardada conserva sus cantidades y su total).
 */
export function applyRedelivery<T extends DetailQuantities>(
  details: T[],
  redelivery?: { lines?: Pick<SalesOrderRedeliveryLine, 'sales_order_detail_id' | 'quantity' | 'quantity_base'>[] } | null,
): T[] {
  if (!redelivery) return details;
  const lines = new Map((redelivery.lines ?? []).map((line) => [line.sales_order_detail_id, line]));
  return details.flatMap((detail) => {
    const line = lines.get(detail.id);
    if (!line || Number(line.quantity) <= EPSILON) return [];
    const copy = Object.assign(Object.create(Object.getPrototypeOf(detail)), detail) as T;
    copy.quantity = Number(line.quantity);
    copy.quantity_base_uom = Number(line.quantity_base);
    return [copy];
  });
}

/** Reposición abierta de una orden (máximo una). */
export async function openRedelivery(
  manager: EntityManager,
  salesOrderId: string,
): Promise<SalesOrderRedelivery | null> {
  return manager.findOne(SalesOrderRedelivery, {
    where: { sales_order_id: salesOrderId, status: 'open' },
    relations: ['lines'],
  });
}

export async function openRedeliveriesByOrder(
  manager: EntityManager,
  salesOrderIds: string[],
): Promise<Map<string, SalesOrderRedelivery>> {
  const ids = [...new Set(salesOrderIds.filter(Boolean))];
  if (!ids.length) return new Map();
  const rows = await manager.find(SalesOrderRedelivery, {
    where: { sales_order_id: In(ids), status: 'open' },
    relations: ['lines'],
  });
  return new Map(rows.map((row) => [row.sales_order_id, row]));
}

/** Reposiciones por id (la parada guarda cuál llevaba). */
export async function redeliveriesById(
  manager: EntityManager,
  ids: Array<string | null | undefined>,
): Promise<Map<string, SalesOrderRedelivery>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (!unique.length) return new Map();
  const rows = await manager.find(SalesOrderRedelivery, { where: { id: In(unique) }, relations: ['lines'] });
  return new Map(rows.map((row) => [row.id, row]));
}
