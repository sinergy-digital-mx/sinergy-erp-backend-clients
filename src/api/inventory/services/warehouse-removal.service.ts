import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { OPEN_TRANSFER_STATUSES } from '../../../entities/inventory/inventory-transfer-status.enum';
import { findWarehousesInUse } from '../../warehouse/utils/warehouse-usage.util';
import {
  WarehouseRemovalDestination,
  WarehouseRemovalResult,
  WarehouseRemovalSummary,
} from '../dto/remove-warehouse.dto';
import { warehouseRemovalBlocker } from '../utils/warehouse-removal.util';
import { InventoryTransferService } from './inventory-transfer.service';

/** Órdenes que aún no salen del almacén: su producto apartado sigue ahí. */
const ORDERS_IN_WAREHOUSE = ['Creada', 'Reservada', 'En Selección', 'Lista para envío'];

/**
 * Quitar un almacén que ya tiene historia: mueve su existencia a otro almacén de la misma
 * sucursal con una transferencia normal (folio y kardex) y lo deja inactivo. Nunca borra historia.
 */
@Injectable()
export class WarehouseRemovalService {
  private readonly logger = new Logger(WarehouseRemovalService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly transfers: InventoryTransferService,
  ) {}

  async summary(id: string, tenantId: string): Promise<WarehouseRemovalSummary> {
    const [warehouse] = await this.dataSource.query(
      `SELECT id, name, status, billing_branch_id FROM warehouses WHERE id = ? AND tenant_id = ? LIMIT 1`,
      [id, tenantId],
    );
    if (!warehouse) throw new NotFoundException('Almacén no encontrado');

    const inUse = await findWarehousesInUse((sql, params) => this.dataSource.query(sql, params), [id]);
    const [stock] = await this.dataSource.query(
      `SELECT COUNT(*) AS batches, COUNT(DISTINCT product_id) AS products
         FROM inv_s_batches WHERE tenant_id = ? AND warehouse_id = ? AND available_quantity > 0`,
      [tenantId, id],
    );
    const [open] = await this.dataSource.query(
      `SELECT COUNT(*) AS total, SUBSTRING_INDEX(GROUP_CONCAT(folio ORDER BY folio), ',', 3) AS folios
         FROM inv_s_inventory_transfers
        WHERE tenant_id = ? AND (source_warehouse_id = ? OR destination_warehouse_id = ?) AND status IN (?)`,
      [tenantId, id, id, OPEN_TRANSFER_STATUSES],
    );
    const [orders] = await this.dataSource.query(
      `SELECT COUNT(DISTINCT so.id) AS total,
              SUBSTRING_INDEX(GROUP_CONCAT(DISTINCT so.folio ORDER BY so.folio), ',', 3) AS folios
         FROM inv_s_batches b
         JOIN inv_s_sales_order_batch_allocations a ON a.inventory_batch_id = b.id AND a.delivered_at IS NULL
         JOIN inv_s_sales_order_details d ON d.id = a.sales_order_detail_id
         JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
        WHERE b.tenant_id = ? AND b.warehouse_id = ? AND so.general_status IN (?)`,
      [tenantId, id, ORDERS_IN_WAREHOUSE],
    );
    // Solo la misma sucursal: a otra sucursal hace falta un envío (Transferencias).
    const destinations: WarehouseRemovalDestination[] = warehouse.billing_branch_id
      ? await this.dataSource.query(
          `SELECT id, name, prefix FROM warehouses
            WHERE tenant_id = ? AND billing_branch_id = ? AND id <> ? AND status = 'active' AND COALESCE(prefix, '') <> ''
            ORDER BY name`,
          [tenantId, warehouse.billing_branch_id, id],
        )
      : [];

    const counts = {
      batches: Number(stock.batches),
      open_transfers: Number(open.total),
      open_orders: Number(orders.total),
    };
    return {
      id: warehouse.id,
      name: warehouse.name,
      status: warehouse.status,
      in_use: inUse.has(id),
      products: Number(stock.products),
      ...counts,
      blocker: warehouseRemovalBlocker(warehouse.name, {
        ...counts,
        destinations: destinations.length,
        order_folios: splitFolios(orders.folios),
        transfer_folios: splitFolios(open.folios),
      }),
      destinations,
    };
  }

  async remove(
    id: string,
    destinationId: string | undefined,
    tenantId: string,
    userId: string,
  ): Promise<WarehouseRemovalResult> {
    const summary = await this.summary(id, tenantId);
    if (summary.blocker) throw new ConflictException(summary.blocker);

    let folio: string | null = null;
    if (summary.batches > 0) {
      const destination = summary.destinations.find((item) => item.id === destinationId);
      if (!destination) {
        throw new BadRequestException(
          `Elige a qué almacén de la sucursal se mueve la existencia de "${summary.name}".`,
        );
      }
      folio = await this.moveStock(summary, destination, tenantId, userId);
    }

    // Se desactiva solo si quedó sin existencia (pudo entrar mercancía mientras tanto).
    const result = await this.dataSource.query(
      `UPDATE warehouses w SET w.status = 'inactive'
        WHERE w.id = ? AND w.tenant_id = ?
          AND NOT EXISTS (SELECT 1 FROM inv_s_batches b WHERE b.warehouse_id = w.id AND b.available_quantity > 0)`,
      [id, tenantId],
    );
    if (!Number(result?.affectedRows)) {
      throw new ConflictException(`Entró existencia nueva a "${summary.name}" mientras se movía. Inténtalo otra vez.`);
    }
    this.logger.log(`Almacén ${id} inactivo; ${summary.batches} lotes movidos${folio ? ` con ${folio}` : ''}`);
    return { id, status: 'inactive', transfer_folio: folio, batches_moved: summary.batches };
  }

  /** Transferencia de toda la existencia, recibida completa. Si la recepción falla, se cancela y el stock regresa. */
  private async moveStock(
    source: WarehouseRemovalSummary,
    destination: WarehouseRemovalDestination,
    tenantId: string,
    userId: string,
  ): Promise<string> {
    const batches: Array<{ id: string; available_quantity: string }> = await this.dataSource.query(
      `SELECT id, available_quantity FROM inv_s_batches
        WHERE tenant_id = ? AND warehouse_id = ? AND available_quantity > 0 ORDER BY created_at, id`,
      [tenantId, source.id],
    );
    const transfer = await this.transfers.create(
      {
        source_warehouse_id: source.id,
        destination_warehouse_id: destination.id,
        notes: `Se quitó el almacén ${source.name}`,
        lines: batches.map((batch) => ({ inventory_batch_id: batch.id, quantity: Number(batch.available_quantity) })),
      },
      tenantId,
      userId,
    );
    try {
      const lines: Array<{ id: string; quantity: string }> = await this.dataSource.query(
        `SELECT id, quantity FROM inv_s_inventory_transfer_lines WHERE inventory_transfer_id = ?`,
        [transfer.id],
      );
      await this.transfers.receive(
        transfer.id,
        { lines: lines.map((line) => ({ id: line.id, quantity_received: Number(line.quantity) })) },
        tenantId,
        userId,
      );
    } catch (error) {
      await this.transfers.cancel(transfer.id, tenantId, userId);
      throw error;
    }
    return transfer.folio;
  }
}

function splitFolios(value: string | null): string[] {
  return value ? String(value).split(',') : [];
}
