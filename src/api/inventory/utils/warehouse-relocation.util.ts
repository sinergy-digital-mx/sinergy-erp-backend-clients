import { v4 as uuidv4 } from 'uuid';
import { OPEN_TRANSFER_STATUSES } from '../../../entities/inventory/inventory-transfer-status.enum';
import {
  CLOSED_ORDER_STATUSES,
  LedgerBalance,
  averageCost,
  mergeLineStatus,
  mergeTaskStatus,
  nextBalance,
  realBalance,
} from './warehouse-removal.util';

export type SqlRunner = (sql: string, params?: unknown[]) => Promise<any[]>;

export interface RelocationContext {
  tenantId: string;
  userId: string;
  source: { id: string; name: string };
  destination: { id: string; name: string };
}

interface StockRow {
  product_id: string;
  uom_id: string;
  quantity: string | number;
}

const LEDGER_CHUNK = 400;
const keyOf = (row: { product_id: string; uom_id: string }): string => `${row.product_id}|${row.uom_id}`;

/**
 * Pasa todo lo vivo de un almacén a otro. Debe correr dentro de una transacción, con los lotes
 * del origen ya bloqueados. Los lotes cambian de almacén (mismo número y etiqueta), así lo
 * apartado a cada orden se va con ellos sin soltar ni volver a apartar.
 */
export async function relocateWarehouse(run: SqlRunner, ctx: RelocationContext): Promise<void> {
  const { tenantId, source, destination } = ctx;
  const stockOf = (warehouseId: string): Promise<StockRow[]> =>
    run(
      `SELECT product_id, uom_id, SUM(available_quantity) AS quantity
         FROM inv_s_batches WHERE tenant_id = ? AND warehouse_id = ? GROUP BY product_id, uom_id`,
      [tenantId, warehouseId],
    );
  const stock = await stockOf(source.id);
  const already = await stockOf(destination.id);
  const arriving = await closeTransfersBetween(run, ctx);

  await run(`UPDATE inv_s_batches SET warehouse_id = ? WHERE tenant_id = ? AND warehouse_id = ?`, [
    destination.id,
    tenantId,
    source.id,
  ]);
  await writeLedger(run, ctx, stock, already, arriving);

  for (const column of ['source_warehouse_id', 'destination_warehouse_id']) {
    await run(
      `UPDATE inv_s_inventory_transfers SET ${column} = ? WHERE tenant_id = ? AND ${column} = ? AND status IN (?)`,
      [destination.id, tenantId, source.id, OPEN_TRANSFER_STATUSES],
    );
  }
  await movePickTasks(run, ctx);

  const move = (table: string, column: string, where = '', params: unknown[] = []): Promise<any[]> =>
    run(`UPDATE ${table} SET ${column} = ? WHERE tenant_id = ? AND ${column} = ?${where}`, [
      destination.id,
      tenantId,
      source.id,
      ...params,
    ]);
  await move('inv_s_sales_orders', 'warehouse_id', ' AND general_status NOT IN (?)', [CLOSED_ORDER_STATUSES]);
  await move('inv_s_purchase_order_batch', 'warehouse_id', ` AND general_status NOT IN ('Recibida', 'Cancelada')`);
  await move('inv_s_inventory_audits', 'warehouse_id', ` AND status IN ('draft', 'submitted')`);
  await move('inv_s_quotations', 'warehouse_id', ` AND general_status = 'Creada'`);
  await move('shippings', 'origin_warehouse_id', ` AND status NOT IN ('Completado', 'Cancelado')`);
  await move('customers', 'warehouse_id');

  // Quien veía el almacén viejo ahora ve el nuevo; si ya lo tenía, solo se quita el viejo.
  await run(
    `INSERT IGNORE INTO user_warehouse_assignments (id, tenant_id, user_id, warehouse_id)
     SELECT UUID(), tenant_id, user_id, ? FROM user_warehouse_assignments WHERE tenant_id = ? AND warehouse_id = ?`,
    [destination.id, tenantId, source.id],
  );
  await run(`DELETE FROM user_warehouse_assignments WHERE tenant_id = ? AND warehouse_id = ?`, [tenantId, source.id]);
}

/**
 * Transferencias abiertas entre los dos almacenes: al volverse uno ya no hay a dónde transferir.
 * Se cierran y la mercancía regresa a su lote. Devuelve lo que entra al destino por este motivo.
 */
async function closeTransfersBetween(run: SqlRunner, ctx: RelocationContext): Promise<StockRow[]> {
  const { tenantId, source, destination } = ctx;
  const transfers = await run(
    `SELECT id FROM inv_s_inventory_transfers
      WHERE tenant_id = ? AND status IN (?)
        AND ((source_warehouse_id = ? AND destination_warehouse_id = ?) OR (source_warehouse_id = ? AND destination_warehouse_id = ?))
      FOR UPDATE`,
    [tenantId, OPEN_TRANSFER_STATUSES, source.id, destination.id, destination.id, source.id],
  );
  if (!transfers.length) return [];
  const ids = transfers.map((row) => row.id);
  const arriving: StockRow[] = await run(
    `SELECT b.product_id, b.uom_id, SUM(l.quantity) AS quantity
       FROM inv_s_inventory_transfer_lines l JOIN inv_s_batches b ON b.id = l.source_inventory_batch_id
      WHERE l.inventory_transfer_id IN (?) GROUP BY b.product_id, b.uom_id`,
    [ids],
  );
  await run(
    `UPDATE inv_s_batches b
       JOIN (SELECT source_inventory_batch_id AS id, SUM(quantity) AS quantity
               FROM inv_s_inventory_transfer_lines WHERE inventory_transfer_id IN (?) GROUP BY source_inventory_batch_id) l ON l.id = b.id
        SET b.available_quantity = b.available_quantity + l.quantity`,
    [ids],
  );
  await run(
    `UPDATE inv_s_inventory_transfers SET status = 'cancelled', notes = TRIM(CONCAT(COALESCE(notes, ''), ' ', ?)) WHERE id IN (?)`,
    [`Cerrada: ${source.name} se unió a ${destination.name}.`, ids],
  );
  return arriving;
}

/**
 * Kardex: un renglón por producto que sale del viejo y otro que entra al nuevo, al costo promedio del viejo.
 * El saldo parte de la existencia real de los lotes, no del último renglón: varios movimientos en el
 * mismo segundo no tienen orden fijo y ese saldo puede venir desfasado.
 */
async function writeLedger(
  run: SqlRunner,
  ctx: RelocationContext,
  stock: StockRow[],
  already: StockRow[],
  arriving: StockRow[],
): Promise<void> {
  const toMap = (rows: StockRow[]): Map<string, number> => new Map(rows.map((row) => [keyOf(row), Number(row.quantity)]));
  const leaving = toMap(stock);
  const present = toMap(already);
  const extra = toMap(arriving);
  const products = [...new Map([...stock, ...arriving].map((row) => [keyOf(row), row])).entries()];
  if (!products.length) return;

  const from = await lastBalances(run, ctx.tenantId, ctx.source.id);
  const to = await lastBalances(run, ctx.tenantId, ctx.destination.id);
  const now = new Date();
  const note = `Cambio de almacén: ${ctx.source.name} → ${ctx.destination.name}`;
  const rows: unknown[][] = [];
  const add = (warehouseId: string, row: StockRow, delta: number, cost: number | null, previous: LedgerBalance) => {
    if (Math.abs(delta) < 0.0005) return;
    const after = nextBalance(previous, delta, cost);
    rows.push([
      uuidv4(), ctx.tenantId, row.product_id, warehouseId, row.uom_id, delta > 0 ? 'transfer_in' : 'transfer_out',
      parseFloat(delta.toFixed(3)), after.quantity, cost, after.cost, now, 'warehouse', ctx.source.id, ctx.userId, note,
    ]);
  };
  for (const [key, row] of products) {
    const quantity = leaving.get(key) ?? 0;
    const currentCost = averageCost(to.get(key));
    const cost = averageCost(from.get(key)) ?? currentCost;
    add(ctx.source.id, row, -quantity, cost, realBalance(quantity, cost));
    add(
      ctx.destination.id,
      row,
      quantity + (extra.get(key) ?? 0),
      cost,
      realBalance(present.get(key) ?? 0, currentCost ?? cost),
    );
  }
  for (let start = 0; start < rows.length; start += LEDGER_CHUNK) {
    await run(
      `INSERT INTO inv_s_stock_ledger
         (id, tenant_id, product_id, warehouse_id, uom_id, movement_type, quantity_delta, balance_after,
          unit_cost_mxn, cost_balance_after_mxn, occurred_at, reference_type, reference_id, created_by, notes)
       VALUES ?`,
      [rows.slice(start, start + LEDGER_CHUNK)],
    );
  }
}

async function lastBalances(run: SqlRunner, tenantId: string, warehouseId: string): Promise<Map<string, LedgerBalance>> {
  const rows = await run(
    `SELECT product_id, uom_id, balance_after, cost_balance_after_mxn FROM (
       SELECT product_id, uom_id, balance_after, cost_balance_after_mxn,
              ROW_NUMBER() OVER (PARTITION BY product_id, uom_id ORDER BY occurred_at DESC, created_at DESC, id DESC) AS rn
         FROM inv_s_stock_ledger WHERE tenant_id = ? AND warehouse_id = ?) last
      WHERE rn = 1`,
    [tenantId, warehouseId],
  );
  return new Map(
    rows.map((row) => [
      keyOf(row),
      {
        quantity: Number(row.balance_after),
        cost: row.cost_balance_after_mxn == null ? null : Number(row.cost_balance_after_mxn),
      },
    ]),
  );
}

/** Mesa de Control: la tarea pasa al nuevo almacén; si la orden ya tenía una ahí, se juntan. */
async function movePickTasks(run: SqlRunner, ctx: RelocationContext): Promise<void> {
  const { tenantId, source, destination } = ctx;
  const tasks: Array<{ id: string; status: string; twin_id: string | null; twin_status: string | null }> = await run(
    `SELECT t.id, t.status, twin.id AS twin_id, twin.status AS twin_status
       FROM control_desk_pick_tasks t
       JOIN control_desk_jobs j ON j.id = t.job_id AND j.status <> 'cancelled'
       JOIN inv_s_sales_orders so ON so.id = j.sales_order_id
       LEFT JOIN control_desk_pick_tasks twin ON twin.job_id = t.job_id AND twin.warehouse_id = ?
      WHERE t.tenant_id = ? AND t.warehouse_id = ? AND so.general_status NOT IN (?)`,
    [destination.id, tenantId, source.id, CLOSED_ORDER_STATUSES],
  );
  const alone = tasks.filter((task) => !task.twin_id).map((task) => task.id);
  if (alone.length) {
    await run(`UPDATE control_desk_pick_tasks SET warehouse_id = ? WHERE id IN (?)`, [destination.id, alone]);
    await run(`UPDATE control_desk_pick_lines SET warehouse_id = ? WHERE task_id IN (?)`, [destination.id, alone]);
  }

  for (const task of tasks.filter((item) => item.twin_id)) {
    const lines = await run(
      `SELECT l.id, l.status, l.quantity_base_requested AS requested, l.quantity_base_picked AS picked,
              twin.id AS twin_id, twin.status AS twin_status
         FROM control_desk_pick_lines l
         LEFT JOIN control_desk_pick_lines twin ON twin.task_id = ? AND twin.sales_order_detail_id = l.sales_order_detail_id
        WHERE l.task_id = ?`,
      [task.twin_id, task.id],
    );
    for (const line of lines) {
      if (!line.twin_id) {
        await run(`UPDATE control_desk_pick_lines SET task_id = ?, warehouse_id = ? WHERE id = ?`, [
          task.twin_id,
          destination.id,
          line.id,
        ]);
        continue;
      }
      // Lo cancelado no suma a lo que hay que surtir.
      if (line.status !== 'cancelled') {
        const keep = line.twin_status === 'cancelled' ? 0 : 1;
        await run(
          `UPDATE control_desk_pick_lines
              SET quantity_base_requested = quantity_base_requested * ? + ?,
                  quantity_base_picked = quantity_base_picked * ? + ?, status = ? WHERE id = ?`,
          [keep, line.requested, keep, line.picked, mergeLineStatus(line.twin_status, line.status), line.twin_id],
        );
      }
      await run(`DELETE FROM control_desk_pick_lines WHERE id = ?`, [line.id]);
    }
    const status = mergeTaskStatus(task.twin_status as string, task.status);
    await run(
      `UPDATE control_desk_pick_tasks t JOIN control_desk_pick_tasks old ON old.id = ?
          SET t.status = ?, t.started_at = COALESCE(t.started_at, old.started_at),
              t.started_by = COALESCE(t.started_by, old.started_by),
              t.completed_at = IF(?, COALESCE(t.completed_at, old.completed_at), NULL),
              t.completed_by = IF(?, COALESCE(t.completed_by, old.completed_by), NULL)
        WHERE t.id = ?`,
      [task.id, status, ['picked', 'short'].includes(status), ['picked', 'short'].includes(status), task.twin_id],
    );
    await run(`DELETE FROM control_desk_pick_tasks WHERE id = ?`, [task.id]);
  }
}
