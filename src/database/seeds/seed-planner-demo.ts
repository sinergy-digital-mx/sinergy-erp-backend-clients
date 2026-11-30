import 'dotenv/config';
import 'reflect-metadata';
import { v4 as uuidv4 } from 'uuid';
import { AppDataSource } from '../data-source';

const TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';
const TIME_ZONE = 'America/Tijuana';
const STATUSES = ['Creada', 'En Selección', 'Lista para entrega', 'En cola'] as const;
const ROUTES = [
  { name: 'Centro', code: 'CENTRO' },
  { name: 'Otay', code: 'OTAY' },
  { name: 'Playas', code: 'PLAYAS' },
] as const;

function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function addIsoDays(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function mondayOf(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  const delta = weekday === 0 ? -6 : 1 - weekday;
  return addIsoDays(iso, delta);
}

async function ensureRoutes(): Promise<Array<{ id: string; code: string }>> {
  const saved: Array<{ id: string; code: string }> = [];
  for (const route of ROUTES) {
    const existing = await AppDataSource.query(
      `SELECT id FROM logistics_routes WHERE tenant_id = ? AND code = ? LIMIT 1`,
      [TENANT_ID, route.code],
    );
    if (existing[0]) {
      await AppDataSource.query(
        `UPDATE logistics_routes SET name = ?, is_active = 1 WHERE id = ?`,
        [route.name, existing[0].id],
      );
      saved.push({ id: existing[0].id, code: route.code });
      continue;
    }
    const id = uuidv4();
    await AppDataSource.query(
      `INSERT INTO logistics_routes
        (id, tenant_id, name, code, description, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'Ruta de prueba', 1, NOW(), NOW())`,
      [id, TENANT_ID, route.name, route.code],
    );
    saved.push({ id, code: route.code });
  }
  return saved;
}

async function nextOsvFolio(): Promise<string> {
  const max = await AppDataSource.query(
    `SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(folio, '-', -1) AS UNSIGNED)), 0) AS maxSeq
     FROM inv_s_sales_orders
     WHERE tenant_id = ? AND folio LIKE 'OSV-%'`,
    [TENANT_ID],
  );
  const next = Number(max[0]?.maxSeq || 0) + 1;
  return `OSV-${String(next).padStart(6, '0')}`;
}

async function main() {
  await AppDataSource.initialize();
  const weekStart = mondayOf(todayIso());
  const days = Array.from({ length: 7 }, (_, index) => addIsoDays(weekStart, index));

  const columns: { COLUMN_NAME: string }[] = await AppDataSource.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'inv_s_sales_orders'
       AND COLUMN_NAME IN ('route_id', 'estimated_delivery_date')`,
  );
  const hasRoute = columns.some((row) => row.COLUMN_NAME === 'route_id');
  const hasEstimate = columns.some((row) => row.COLUMN_NAME === 'estimated_delivery_date');

  const source = await AppDataSource.query(
    `SELECT fiscal_configuration_id, billing_branch_id, warehouse_id, created_by
     FROM inv_s_sales_orders
     WHERE tenant_id = ?
     ORDER BY created_at DESC
     LIMIT 1`,
    [TENANT_ID],
  );
  if (!source[0]?.fiscal_configuration_id || !source[0]?.created_by) {
    throw new Error('Verdulería no tiene una orden de la cual copiar sucursal y almacén');
  }

  const routes = await ensureRoutes();
  const customers: { id: number }[] = await AppDataSource.query(
    `SELECT id FROM customers
     WHERE tenant_id = ?
       AND (NULLIF(name, '') IS NOT NULL OR NULLIF(company_name, '') IS NOT NULL)
     ORDER BY id DESC
     LIMIT 14`,
    [TENANT_ID],
  );
  if (customers.length < 7) {
    throw new Error('No hay suficientes clientes en Verdulería para las órdenes de prueba');
  }

  for (let index = 0; index < customers.length; index += 1) {
    const route = routes[index % routes.length];
    await AppDataSource.query(
      `UPDATE customers SET default_route_id = ? WHERE id = ? AND tenant_id = ?`,
      [route.id, customers[index].id, TENANT_ID],
    );
  }

  const demoRows: { id: string; folio: string }[] = await AppDataSource.query(
    `SELECT id, folio
     FROM inv_s_sales_orders
     WHERE tenant_id = ?
       AND (folio LIKE 'PLN-DEMO-%' OR notes = 'Orden de prueba del planificador')
     ORDER BY expected_delivery_date, folio`,
    [TENANT_ID],
  );
  for (const row of demoRows) {
    if (!String(row.folio).startsWith('PLN-DEMO-')) continue;
    const folio = await nextOsvFolio();
    await AppDataSource.query(`UPDATE inv_s_sales_orders SET folio = ? WHERE id = ?`, [folio, row.id]);
    row.folio = folio;
    console.log(folio);
  }

  let created = 0;
  for (let index = 0; index < 14; index += 1) {
    const day = days[Math.floor(index / 2)];
    const status = STATUSES[index % STATUSES.length];
    const customer = customers[index % customers.length];
    const route = routes[index % routes.length];
    const sortOrder = index % 2;
    const folio = demoRows[index]?.folio || (await nextOsvFolio());

    let orderId = demoRows[index]?.id as string | undefined;
    if (orderId) {
      const sets = [
        'customer_id = ?',
        'expected_delivery_date = ?',
        'sales_order_type = ?',
        'payment_status = ?',
        'general_status = ?',
        'notes = ?',
        'for_shipping = 1',
        'public_invoice_code = NULL',
      ];
      const params: Array<string | number> = [
        customer.id,
        day,
        'MANUAL',
        'Pendiente',
        status,
        'Orden de prueba del planificador',
      ];
      if (hasEstimate) {
        sets.push('estimated_delivery_date = ?');
        params.push(day);
      }
      if (hasRoute) {
        sets.push('route_id = ?');
        params.push(route.id);
      }
      params.push(orderId);
      await AppDataSource.query(
        `UPDATE inv_s_sales_orders SET ${sets.join(', ')} WHERE id = ?`,
        params,
      );
    } else {
      orderId = uuidv4();
      const insertColumns = [
        'id',
        'tenant_id',
        'folio',
        'public_invoice_code',
        'fiscal_configuration_id',
        'billing_branch_id',
        'warehouse_id',
        'customer_id',
        'expected_delivery_date',
        'sales_order_type',
        'payment_status',
        'general_status',
        'notes',
        'for_shipping',
        'requires_selection_assembly',
        'created_by',
        'subtotal',
        'iva_total',
        'ieps_total',
        'discount_total',
        'total',
        'currency',
        'created_at',
        'updated_at',
      ];
      const values: Array<string | number | null> = [
        orderId,
        TENANT_ID,
        folio,
        null,
        source[0].fiscal_configuration_id,
        source[0].billing_branch_id,
        source[0].warehouse_id,
        customer.id,
        day,
        'MANUAL',
        'Pendiente',
        status,
        'Orden de prueba del planificador',
        1,
        0,
        source[0].created_by,
        0,
        0,
        0,
        0,
        0,
        'MXN',
      ];
      const placeholders = values.map(() => '?').concat(['NOW()', 'NOW()']);
      if (hasEstimate) {
        insertColumns.push('estimated_delivery_date');
        values.push(day);
        placeholders.push('?');
      }
      if (hasRoute) {
        insertColumns.push('route_id');
        values.push(route.id);
        placeholders.push('?');
      }
      await AppDataSource.query(
        `INSERT INTO inv_s_sales_orders (${insertColumns.join(', ')}) VALUES (${placeholders.join(', ')})`,
        values,
      );
      created += 1;
    }

    const placement = await AppDataSource.query(
      `SELECT id FROM planner_placements WHERE tenant_id = ? AND sales_order_id = ? LIMIT 1`,
      [TENANT_ID, orderId],
    );
    if (placement[0]) {
      await AppDataSource.query(
        `UPDATE planner_placements SET planned_date = ?, sort_order = ? WHERE id = ?`,
        [day, sortOrder, placement[0].id],
      );
    } else {
      await AppDataSource.query(
        `INSERT INTO planner_placements
          (id, tenant_id, sales_order_id, planned_date, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
        [uuidv4(), TENANT_ID, orderId, day, sortOrder],
      );
    }
  }

  console.log(
    `Rutas ${routes.map((route) => route.code).join(', ')}. ` +
      `Clientes con ruta: ${customers.length}. Órdenes nuevas: ${created}. Semana ${days[0]} a ${days[6]}.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (AppDataSource.isInitialized) await AppDataSource.destroy();
  });
