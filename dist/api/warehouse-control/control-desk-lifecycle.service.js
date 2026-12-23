"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var ControlDeskLifecycleService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ControlDeskLifecycleService = exports.DESK_CHANGE_NOTE_PREFIX = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const inventory_batch_entity_1 = require("../../entities/purchase-orders/inventory-batch.entity");
const warehouse_entity_1 = require("../../entities/warehouse/warehouse.entity");
const control_desk_job_entity_1 = require("../../entities/control-desk/control-desk-job.entity");
const control_desk_pick_task_entity_1 = require("../../entities/control-desk/control-desk-pick-task.entity");
const control_desk_pick_line_entity_1 = require("../../entities/control-desk/control-desk-pick-line.entity");
const current_delivery_util_1 = require("../sales-orders/utils/current-delivery.util");
const control_desk_constants_1 = require("../../entities/control-desk/control-desk.constants");
exports.DESK_CHANGE_NOTE_PREFIX = 'Cambió la orden: ';
let ControlDeskLifecycleService = ControlDeskLifecycleService_1 = class ControlDeskLifecycleService {
    logger = new common_1.Logger(ControlDeskLifecycleService_1.name);
    async findActiveJob(manager, tenantId, salesOrderId) {
        return manager.findOne(control_desk_job_entity_1.ControlDeskJob, {
            where: { tenant_id: tenantId, sales_order_id: salesOrderId },
            relations: ['tasks', 'tasks.lines'],
        });
    }
    assertJobEditable(job) {
        if (!job || job.status === 'cancelled') {
            return;
        }
        const tasks = job.tasks ?? [];
        const busy = tasks.some((task) => task.status !== 'pending');
        if (busy) {
            throw new common_1.BadRequestException('No se puede editar la orden: el picking de Mesa de Control ya empezó');
        }
    }
    async syncJobForSalesOrder(manager, params) {
        const { tenantId, userId, salesOrder, requiresSelection } = params;
        const details = (0, current_delivery_util_1.applyRedelivery)(params.details, await (0, current_delivery_util_1.openRedelivery)(manager, salesOrder.id));
        const existing = await this.findActiveJob(manager, tenantId, salesOrder.id);
        if (!requiresSelection) {
            if (existing && existing.status !== 'cancelled') {
                this.assertJobEditable(existing);
                await this.cancelJob(manager, existing, userId);
            }
            return null;
        }
        const branchId = salesOrder.billing_branch_id;
        if (!branchId) {
            throw new common_1.BadRequestException('La orden necesita sucursal para entrar a Mesa de Control');
        }
        if (existing) {
            this.assertJobEditable(existing);
            await manager.delete(control_desk_job_entity_1.ControlDeskJob, { id: existing.id });
        }
        return this.createJob(manager, {
            tenantId,
            userId,
            salesOrder,
            details,
            billingBranchId: branchId,
        });
    }
    async dropJob(manager, tenantId, salesOrderId) {
        const job = await this.findActiveJob(manager, tenantId, salesOrderId);
        if (!job)
            return;
        this.assertJobEditable(job);
        await manager.delete(control_desk_job_entity_1.ControlDeskJob, { id: job.id });
    }
    async detachDetails(manager, tenantId, salesOrderId, detailIds) {
        const job = await this.findActiveJob(manager, tenantId, salesOrderId);
        if (!job || job.status === 'cancelled')
            return null;
        const ids = new Set(detailIds);
        const context = { job, touched: new Set(), warehouseByDetail: new Map() };
        for (const task of job.tasks ?? []) {
            for (const line of task.lines ?? []) {
                if (!ids.has(line.sales_order_detail_id))
                    continue;
                context.touched.add(task.id);
                if (!context.warehouseByDetail.has(line.sales_order_detail_id)) {
                    context.warehouseByDetail.set(line.sales_order_detail_id, line.warehouse_id);
                }
                await manager.delete(control_desk_pick_line_entity_1.ControlDeskPickLine, { id: line.id });
            }
        }
        return context;
    }
    async attachDetails(manager, context, params) {
        const { job, touched } = context;
        const { tenantId, userId, details, billingBranchId } = params;
        const tasks = await manager.find(control_desk_pick_task_entity_1.ControlDeskPickTask, { where: { job_id: job.id } });
        const byWarehouse = new Map(tasks.map((task) => [task.warehouse_id, task]));
        for (const detail of details) {
            const splits = await this.splitDetailByHeld(manager, detail, billingBranchId, tenantId, context.warehouseByDetail.get(detail.id) ?? null);
            for (const split of splits) {
                let task = byWarehouse.get(split.warehouseId);
                if (!task) {
                    task = await manager.save(control_desk_pick_task_entity_1.ControlDeskPickTask, manager.create(control_desk_pick_task_entity_1.ControlDeskPickTask, {
                        id: (0, uuid_1.v4)(),
                        tenant_id: tenantId,
                        job_id: job.id,
                        warehouse_id: split.warehouseId,
                        status: 'pending',
                    }));
                    byWarehouse.set(split.warehouseId, task);
                }
                touched.add(task.id);
                await manager.save(control_desk_pick_line_entity_1.ControlDeskPickLine, manager.create(control_desk_pick_line_entity_1.ControlDeskPickLine, {
                    id: (0, uuid_1.v4)(),
                    tenant_id: tenantId,
                    task_id: task.id,
                    sales_order_detail_id: detail.id,
                    warehouse_id: split.warehouseId,
                    quantity_base_requested: split.quantityBase,
                    quantity_base_picked: 0,
                    status: 'pending',
                }));
            }
        }
        const warehouseIds = [];
        for (const task of byWarehouse.values()) {
            if (!touched.has(task.id))
                continue;
            warehouseIds.push(task.warehouse_id);
            const left = await manager.count(control_desk_pick_line_entity_1.ControlDeskPickLine, { where: { task_id: task.id } });
            if (!left) {
                await manager.delete(control_desk_pick_task_entity_1.ControlDeskPickTask, { id: task.id });
                continue;
            }
            if (task.status === 'pending') {
                if (job.position_id && params.note) {
                    await manager.update(control_desk_pick_task_entity_1.ControlDeskPickTask, { id: task.id }, { return_note: params.note.slice(0, 500) });
                }
                continue;
            }
            await manager.update(control_desk_pick_line_entity_1.ControlDeskPickLine, { task_id: task.id, status: 'short' }, { status: 'pending' });
            await manager.update(control_desk_pick_task_entity_1.ControlDeskPickTask, { id: task.id }, {
                status: task.status === 'cancelled' ? 'pending' : 'in_progress',
                completed_at: null,
                completed_by: null,
                return_note: params.note.slice(0, 500) || null,
                returned_at: new Date(),
                returned_by: userId,
            });
        }
        await this.refreshJobProgress(manager, job.id, userId);
        return { warehouseIds };
    }
    async splitDetailByHeld(manager, detail, billingBranchId, tenantId, currentWarehouseId) {
        const needed = Number(detail.quantity_base_uom || 0);
        const rows = await manager.query(`SELECT b.warehouse_id, SUM(a.quantity_allocated) AS held
         FROM inv_s_sales_order_batch_allocations a
         JOIN inv_s_batches b ON b.id = a.inventory_batch_id
        WHERE a.sales_order_detail_id = ? AND a.delivered_at IS NULL
        GROUP BY b.warehouse_id
        ORDER BY held DESC`, [detail.id]);
        const splits = rows
            .map((row) => ({ warehouseId: row.warehouse_id, quantityBase: parseFloat(Number(row.held).toFixed(3)) }))
            .filter((row) => row.quantityBase > 0);
        if (!splits.length && !currentWarehouseId) {
            return this.splitDetailByStock(manager, detail, billingBranchId, tenantId);
        }
        const held = splits.reduce((sum, row) => sum + row.quantityBase, 0);
        const missing = parseFloat((needed - held).toFixed(3));
        if (!splits.length)
            return [{ warehouseId: currentWarehouseId, quantityBase: Math.max(needed, 0) }];
        if (missing > 0.0005)
            splits[0].quantityBase = parseFloat((splits[0].quantityBase + missing).toFixed(3));
        return splits;
    }
    async cancelJobForSalesOrder(manager, tenantId, salesOrderId, userId) {
        const job = await this.findActiveJob(manager, tenantId, salesOrderId);
        if (!job || job.status === 'cancelled') {
            return;
        }
        await this.cancelJob(manager, job, userId);
    }
    async cancelJob(manager, job, userId) {
        if (job.tasks?.length) {
            for (const task of job.tasks) {
                await manager.update(control_desk_pick_line_entity_1.ControlDeskPickLine, { task_id: task.id }, { status: 'cancelled' });
                await manager.update(control_desk_pick_task_entity_1.ControlDeskPickTask, { id: task.id }, { status: 'cancelled' });
            }
        }
        else {
            const tasks = await manager.find(control_desk_pick_task_entity_1.ControlDeskPickTask, {
                where: { job_id: job.id },
            });
            for (const task of tasks) {
                await manager.update(control_desk_pick_line_entity_1.ControlDeskPickLine, { task_id: task.id }, { status: 'cancelled' });
                await manager.update(control_desk_pick_task_entity_1.ControlDeskPickTask, { id: task.id }, { status: 'cancelled' });
            }
        }
        await manager.update(control_desk_job_entity_1.ControlDeskJob, { id: job.id }, {
            status: 'cancelled',
            position_id: null,
            updated_by: userId,
        });
    }
    deriveJobStatus(tasks, hasPosition = false) {
        const active = tasks.filter((task) => task.status !== 'cancelled');
        const hasShortage = active.some((task) => task.status === 'short');
        const allTerminal = active.length > 0 &&
            active.every((task) => control_desk_constants_1.CONTROL_DESK_TERMINAL_TASK_STATUSES.includes(task.status));
        if (allTerminal) {
            return { status: 'assembling', hasShortage };
        }
        if (hasPosition) {
            return { status: 'picking', hasShortage };
        }
        return { status: 'released', hasShortage };
    }
    async refreshJobProgress(manager, jobId, userId, preserveAssembly = false) {
        const job = await manager.findOne(control_desk_job_entity_1.ControlDeskJob, {
            where: { id: jobId },
            relations: ['tasks'],
        });
        if (!job) {
            throw new common_1.BadRequestException('Job de Mesa de Control no encontrado');
        }
        if (job.status === 'cancelled') {
            return job;
        }
        const derived = this.deriveJobStatus(job.tasks ?? [], !!job.position_id);
        let nextStatus = derived.status;
        if (job.status === 'assembled' && derived.status === 'assembling') {
            nextStatus = 'assembled';
        }
        else if (preserveAssembly &&
            (job.status === 'assembling' || job.status === 'assembled') &&
            derived.status === 'assembling') {
            nextStatus = job.status;
        }
        await manager.update(control_desk_job_entity_1.ControlDeskJob, { id: job.id }, {
            status: nextStatus,
            has_shortage: derived.hasShortage,
            ...(userId ? { updated_by: userId } : {}),
        });
        job.status = nextStatus;
        job.has_shortage = derived.hasShortage;
        return job;
    }
    async createJob(manager, params) {
        const { tenantId, userId, salesOrder, details, billingBranchId } = params;
        const job = manager.create(control_desk_job_entity_1.ControlDeskJob, {
            id: (0, uuid_1.v4)(),
            tenant_id: tenantId,
            sales_order_id: salesOrder.id,
            billing_branch_id: billingBranchId,
            position_id: null,
            status: 'released',
            has_shortage: false,
            created_by: userId,
            updated_by: userId,
        });
        await manager.save(control_desk_job_entity_1.ControlDeskJob, job);
        const tasksByWarehouse = new Map();
        for (const detail of details) {
            const splits = await this.splitDetailByStock(manager, detail, billingBranchId, tenantId);
            for (const split of splits) {
                let bucket = tasksByWarehouse.get(split.warehouseId);
                if (!bucket) {
                    const task = manager.create(control_desk_pick_task_entity_1.ControlDeskPickTask, {
                        id: (0, uuid_1.v4)(),
                        tenant_id: tenantId,
                        job_id: job.id,
                        warehouse_id: split.warehouseId,
                        status: 'pending',
                    });
                    await manager.save(control_desk_pick_task_entity_1.ControlDeskPickTask, task);
                    bucket = { task, lines: [] };
                    tasksByWarehouse.set(split.warehouseId, bucket);
                }
                const line = manager.create(control_desk_pick_line_entity_1.ControlDeskPickLine, {
                    id: (0, uuid_1.v4)(),
                    tenant_id: tenantId,
                    task_id: bucket.task.id,
                    sales_order_detail_id: detail.id,
                    warehouse_id: split.warehouseId,
                    quantity_base_requested: split.quantityBase,
                    quantity_base_picked: 0,
                    status: 'pending',
                });
                await manager.save(control_desk_pick_line_entity_1.ControlDeskPickLine, line);
                bucket.lines.push(line);
            }
        }
        job.tasks = [...tasksByWarehouse.values()].map((bucket) => bucket.task);
        this.logger.log(`Job Mesa de Control ${job.id} para OV ${salesOrder.folio}: ${job.tasks.length} almacén(es)`);
        return job;
    }
    async splitDetailByStock(manager, detail, billingBranchId, tenantId) {
        const needed = parseFloat(detail.quantity_base_uom.toString());
        const stocks = await manager
            .createQueryBuilder(inventory_batch_entity_1.InventoryBatch, 'batch')
            .innerJoin('batch.warehouse', 'warehouse')
            .select('warehouse.id', 'warehouse_id')
            .addSelect('SUM(batch.available_quantity)', 'available')
            .addSelect('MIN(batch.created_at)', 'oldest')
            .where('warehouse.billing_branch_id = :billingBranchId', {
            billingBranchId,
        })
            .andWhere('warehouse.tenant_id = :tenantId', { tenantId })
            .andWhere('batch.product_id = :productId', {
            productId: detail.product_id,
        })
            .andWhere('batch.available_quantity > 0')
            .groupBy('warehouse.id')
            .orderBy('oldest', 'ASC')
            .addOrderBy('available', 'DESC')
            .getRawMany();
        const splits = [];
        let remaining = needed;
        for (const row of stocks) {
            if (remaining <= 0) {
                break;
            }
            const available = parseFloat(row.available?.toString() || '0');
            const take = Math.min(available, remaining);
            if (take <= 0) {
                continue;
            }
            splits.push({
                warehouseId: row.warehouse_id,
                quantityBase: parseFloat(take.toFixed(3)),
            });
            remaining = parseFloat((remaining - take).toFixed(3));
        }
        if (remaining > 0 || !splits.length) {
            const fallbackId = stocks.sort((a, b) => parseFloat(b.available?.toString() || '0') -
                parseFloat(a.available?.toString() || '0'))[0]?.warehouse_id ??
                (await this.firstWarehouseOfBranch(manager, tenantId, billingBranchId));
            if (!fallbackId) {
                throw new common_1.BadRequestException('La sucursal no tiene almacenes para Mesa de Control');
            }
            const existing = splits.find((s) => s.warehouseId === fallbackId);
            if (existing) {
                existing.quantityBase = parseFloat((existing.quantityBase + remaining).toFixed(3));
            }
            else {
                splits.push({
                    warehouseId: fallbackId,
                    quantityBase: remaining,
                });
            }
        }
        return splits;
    }
    async firstWarehouseOfBranch(manager, tenantId, billingBranchId) {
        const warehouse = await manager.findOne(warehouse_entity_1.Warehouse, {
            where: {
                tenant_id: tenantId,
                billing_branch_id: billingBranchId,
                status: 'active',
            },
            order: { created_at: 'ASC' },
        });
        return warehouse?.id ?? null;
    }
};
exports.ControlDeskLifecycleService = ControlDeskLifecycleService;
exports.ControlDeskLifecycleService = ControlDeskLifecycleService = ControlDeskLifecycleService_1 = __decorate([
    (0, common_1.Injectable)()
], ControlDeskLifecycleService);
//# sourceMappingURL=control-desk-lifecycle.service.js.map