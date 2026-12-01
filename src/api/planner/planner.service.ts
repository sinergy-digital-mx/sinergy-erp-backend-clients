import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UpdatePlannerPlacementsDto } from './dto/update-planner-placements.dto';
import {
  PLANNER_ELIGIBLE_STATUSES,
  PlannerCard,
  PlannerWeekBucket,
  bucketPlannerWeek,
  isRealIsoDate,
  todayInTimeZone,
  weekDaysFrom,
} from './planner-week.util';

interface PlannerSqlRow {
  sales_order_id: string;
  folio: string;
  customer_id: number | string;
  customer_name: string | null;
  city: string | null;
  general_status: string;
  tentative_date: string | Date | null;
  route_code: string | null;
  route_name: string | null;
  sort_order: number | string | null;
  planned_date: string | Date | null;
  has_placement: number | boolean | null;
}

@Injectable()
export class PlannerService {
  constructor(private readonly dataSource: DataSource) {}

  async getWeek(tenantId: string, from?: string): Promise<PlannerWeekBucket> {
    const anchor = this.anchorDate(from);
    const days = weekDaysFrom(anchor);
    const rows = await this.dataSource.query(WEEK_SQL, [
      tenantId,
      days[0],
      days[6],
    ]);
    return bucketPlannerWeek(rows.map((row: PlannerSqlRow) => this.toCard(row)), days);
  }

  /**
   * Guarda el día y el orden de armado.
   * La fecha tentativa de la orden no se modifica.
   */
  async savePlacements(
    tenantId: string,
    dto: UpdatePlannerPlacementsDto,
  ): Promise<{ updated: number }> {
    const ids = dto.placements.map((item) => item.sales_order_id);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('La orden viene repetida.');
    }

    const placeholders = ids.map(() => '?').join(', ');
    await this.dataSource.transaction(async (manager) => {
      const orders: { id: string; for_shipping: number | boolean; general_status: string }[] =
        await manager.query(
          `
          SELECT id, for_shipping, general_status
          FROM inv_s_sales_orders
          WHERE tenant_id = ? AND id IN (${placeholders})
          `,
          [tenantId, ...ids],
        );
      const byId = new Map(orders.map((order) => [order.id, order]));
      for (const item of dto.placements) {
        const order = byId.get(item.sales_order_id);
        if (!order) {
          throw new BadRequestException('No encontramos la orden.');
        }
        const ships = Number(order.for_shipping) === 1;
        const eligible = (PLANNER_ELIGIBLE_STATUSES as readonly string[]).includes(
          order.general_status,
        );
        if (!ships || !eligible) {
          throw new BadRequestException('La orden ya no se puede acomodar en el planificador.');
        }
        if (item.planned_date && !isRealIsoDate(item.planned_date)) {
          throw new BadRequestException('La fecha del día no es válida.');
        }
      }

      for (const item of dto.placements) {
        await manager.query(
          `
          INSERT INTO planner_placements (
            id, tenant_id, sales_order_id, planned_date, sort_order, created_at, updated_at
          ) VALUES (UUID(), ?, ?, ?, ?, NOW(), NOW())
          ON DUPLICATE KEY UPDATE
            planned_date = VALUES(planned_date),
            sort_order = VALUES(sort_order),
            updated_at = NOW()
          `,
          [tenantId, item.sales_order_id, item.planned_date ?? null, item.sort_order],
        );
      }
    });

    return { updated: dto.placements.length };
  }

  private anchorDate(from?: string): string {
    if (!from) return todayInTimeZone(new Date());
    if (!isRealIsoDate(from)) {
      throw new BadRequestException('La fecha de la semana no es válida.');
    }
    return from;
  }

  private toCard(row: PlannerSqlRow): PlannerCard {
    return {
      sales_order_id: row.sales_order_id,
      folio: row.folio,
      customer_id: Number(row.customer_id),
      customer_name: (row.customer_name || row.folio || '').trim(),
      city: blankToNull(row.city),
      general_status: row.general_status,
      tentative_date: asIsoDate(row.tentative_date),
      route_code: blankToNull(row.route_code),
      route_name: blankToNull(row.route_name),
      sort_order: row.sort_order == null || row.sort_order === '' ? null : Number(row.sort_order),
      planned_date: asIsoDate(row.planned_date),
      has_placement: Number(row.has_placement) === 1 || row.has_placement === true,
    };
  }
}

function blankToNull(value: string | null | undefined): string | null {
  const text = value?.trim();
  return text ? text : null;
}

function asIsoDate(value: string | Date | null | undefined): string | null {
  if (value == null || value === '') return null;
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  const text = String(value).slice(0, 10);
  return isRealIsoDate(text) ? text : null;
}

const WEEK_SQL = `
  SELECT
    so.id AS sales_order_id,
    so.folio,
    so.customer_id,
    so.general_status,
    COALESCE(
      NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''),
      NULLIF(c.company_name, ''),
      NULLIF(so.walk_in_name, ''),
      so.folio
    ) AS customer_name,
    COALESCE(
      (
        SELECT ca.city
        FROM customer_addresses ca
        WHERE ca.customer_id = c.id
          AND ca.tenant_id = so.tenant_id
          AND ca.status = 1
          AND ca.type = 'shipping'
        ORDER BY ca.is_primary DESC, ca.id
        LIMIT 1
      ),
      (
        SELECT ca.city
        FROM customer_addresses ca
        WHERE ca.customer_id = c.id
          AND ca.tenant_id = so.tenant_id
          AND ca.status = 1
          AND ca.is_primary = 1
        ORDER BY ca.id
        LIMIT 1
      ),
      NULLIF(c.fiscal_city, '')
    ) AS city,
    DATE_FORMAT(COALESCE(so.estimated_delivery_date, so.expected_delivery_date), '%Y-%m-%d') AS tentative_date,
    DATE_FORMAT(pp.planned_date, '%Y-%m-%d') AS planned_date,
    pp.sort_order,
    (pp.id IS NOT NULL) AS has_placement,
    lr.code AS route_code,
    lr.name AS route_name
  FROM inv_s_sales_orders so
  INNER JOIN customers c ON c.id = so.customer_id
  LEFT JOIN planner_placements pp
    ON pp.sales_order_id = so.id AND pp.tenant_id = so.tenant_id
  LEFT JOIN logistics_routes lr
    ON lr.id = COALESCE(so.route_id, c.default_route_id) AND lr.tenant_id = so.tenant_id
  WHERE so.tenant_id = ?
    AND so.for_shipping = 1
    AND so.general_status IN ('Creada', 'Creada PEPS', 'En Selección', 'Lista para entrega', 'Lista para envío', 'En cola', 'En Camino', 'En camión')
    AND (
      pp.sales_order_id IS NULL
      OR pp.planned_date IS NULL
      OR pp.planned_date BETWEEN ? AND ?
    )
`;
