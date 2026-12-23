"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var WarehouseControlService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WarehouseControlService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const uuid_1 = require("uuid");
const sales_order_entity_1 = require("../../entities/sales-orders/sales-order.entity");
const sales_order_detail_entity_1 = require("../../entities/sales-orders/sales-order-detail.entity");
const billing_branch_entity_1 = require("../../entities/billing/billing-branch.entity");
const warehouse_entity_1 = require("../../entities/warehouse/warehouse.entity");
const control_desk_job_entity_1 = require("../../entities/control-desk/control-desk-job.entity");
const control_desk_pick_task_entity_1 = require("../../entities/control-desk/control-desk-pick-task.entity");
const control_desk_pick_line_entity_1 = require("../../entities/control-desk/control-desk-pick-line.entity");
const control_desk_position_entity_1 = require("../../entities/control-desk/control-desk-position.entity");
const user_warehouse_assignment_entity_1 = require("../../entities/control-desk/user-warehouse-assignment.entity");
const control_desk_constants_1 = require("../../entities/control-desk/control-desk.constants");
const sales_order_fulfillment_service_1 = require("../sales-orders/services/sales-order-fulfillment.service");
const core_1 = require("@nestjs/core");
const sales_order_service_1 = require("../sales-orders/services/sales-order.service");
const control_desk_lifecycle_service_1 = require("./control-desk-lifecycle.service");
const planner_week_util_1 = require("../planner/planner-week.util");
const control_desk_settings_service_1 = require("../realtime/control-desk-settings.service");
const realtime_gateway_1 = require("../realtime/realtime.gateway");
const shippings_service_1 = require("../shippings/shippings.service");
const planner_service_1 = require("../planner/planner.service");
const planner_week_util_2 = require("../planner/planner-week.util");
const pos_sale_collection_mapper_1 = require("../pos-shifts/mappers/pos-sale-collection.mapper");
const sales_order_desk_status_1 = require("../sales-orders/sales-order-desk-status");
const current_delivery_util_1 = require("../sales-orders/utils/current-delivery.util");
const sales_order_redelivery_line_entity_1 = require("../../entities/sales-orders/sales-order-redelivery-line.entity");
const WEIGHT_UOM_NAMES = new Set(['kg', 'kgs', 'kilo', 'kilos', 'kilogramo', 'kilogramos']);
const WEIGHT_MAX_OVER = 1.5;
function isWeightUomName(name) {
    return WEIGHT_UOM_NAMES.has((name ?? '').trim().toLowerCase());
}
function formatQty(value) {
    return parseFloat(value.toFixed(3)).toString();
}
function shortageSummary(plan) {
    return plan.map((item) => item.label).join(', ');
}
let WarehouseControlService = WarehouseControlService_1 = class WarehouseControlService {
    soRepo;
    jobRepo;
    taskRepo;
    positionRepo;
    assignmentRepo;
    branchRepo;
    warehouseRepo;
    fulfillmentService;
    lifecycle;
    dataSource;
    settingsService;
    realtime;
    shippings;
    planner;
    moduleRef;
    logger = new common_1.Logger(WarehouseControlService_1.name);
    constructor(soRepo, jobRepo, taskRepo, positionRepo, assignmentRepo, branchRepo, warehouseRepo, fulfillmentService, lifecycle, dataSource, settingsService, realtime, shippings, planner, moduleRef) {
        this.soRepo = soRepo;
        this.jobRepo = jobRepo;
        this.taskRepo = taskRepo;
        this.positionRepo = positionRepo;
        this.assignmentRepo = assignmentRepo;
        this.branchRepo = branchRepo;
        this.warehouseRepo = warehouseRepo;
        this.fulfillmentService = fulfillmentService;
        this.lifecycle = lifecycle;
        this.dataSource = dataSource;
        this.settingsService = settingsService;
        this.realtime = realtime;
        this.shippings = shippings;
        this.planner = planner;
        this.moduleRef = moduleRef;
    }
    getSettings(tenantId) {
        return this.settingsService.get(tenantId);
    }
    async updateSettings(tenantId, dto) {
        const next = await this.settingsService.update(tenantId, dto);
        this.notify(tenantId, null, 'settings');
        return next;
    }
    async listWarehouses(tenantId, billingBranchId) {
        const rows = await this.warehouseRepo.find({
            where: {
                tenant_id: tenantId,
                ...(billingBranchId ? { billing_branch_id: billingBranchId } : {}),
            },
            order: { name: 'ASC' },
        });
        return rows.map((row) => ({
            id: row.id,
            name: row.name,
            code: row.code,
            prefix: row.prefix ?? null,
            billing_branch_id: row.billing_branch_id,
            storage_kind: row.storage_kind ?? null,
        }));
    }
    async updateWarehouseKind(tenantId, id, dto) {
        const row = await this.warehouseRepo.findOne({ where: { id, tenant_id: tenantId } });
        if (!row)
            throw new common_1.NotFoundException('Almacén no encontrado');
        row.storage_kind = dto.storage_kind ?? null;
        await this.warehouseRepo.save(row);
        this.notify(tenantId, null, 'warehouse');
        return { id: row.id, name: row.name, code: row.code, prefix: row.prefix ?? null, storage_kind: row.storage_kind };
    }
    async dispatch(jobId, dto, tenantId, actor) {
        this.assertAdminOrUnscoped(actor, await this.getAssignedWarehouses(tenantId, actor.userId));
        const job = await this.loadJobOrFail(jobId, tenantId);
        const so = job.sales_order;
        if (!so || !(0, sales_order_desk_status_1.isReadyToShipStatus)(so.general_status)) {
            throw new common_1.BadRequestException('Primero marca la orden como Armada.');
        }
        if (dto.action === 'store') {
            const settings = await this.settingsService.get(tenantId);
            if (!settings.storage_positions) {
                throw new common_1.BadRequestException('Las posiciones de resguardo no están activas.');
            }
            await this.dataSource.transaction(async (manager) => {
                const position = dto.position_id
                    ? await this.requirePosition(manager, tenantId, dto.position_id, job.billing_branch_id, 'storage')
                    : await this.nextFreePosition(manager, tenantId, job.billing_branch_id, job.id, 'storage');
                if (!position) {
                    throw new common_1.BadRequestException('No hay posiciones de resguardo libres. Créalas en Configurar.');
                }
                const occupant = await manager.findOne(control_desk_job_entity_1.ControlDeskJob, { where: { position_id: position.id } });
                if (occupant && occupant.id !== job.id && occupant.status !== 'cancelled') {
                    throw new common_1.BadRequestException(`La posición ${position.code} ya está ocupada`);
                }
                if (occupant && occupant.id !== job.id) {
                    await manager.update(control_desk_job_entity_1.ControlDeskJob, { id: occupant.id }, { position_id: null });
                }
                await manager.update(control_desk_job_entity_1.ControlDeskJob, { id: job.id }, { position_id: position.id, stored_at: new Date(), updated_by: actor.userId });
            });
            this.notify(tenantId, job, 'store');
            return this.findOneJob(job.id, tenantId, actor);
        }
        const [placement] = await this.dataSource.query(`SELECT planner_shipment_id FROM planner_placements WHERE tenant_id = ? AND sales_order_id = ? LIMIT 1`, [tenantId, so.id]);
        if (!placement?.planner_shipment_id) {
            throw new common_1.BadRequestException('La orden no tiene envío planeado. Acomódala en un envío del Planificador o usa "Agregar a un viaje".');
        }
        const manager = this.dataSource.manager;
        let shipment = await this.planner.getShipmentOrFail(manager, tenantId, placement.planner_shipment_id);
        if ((dto.truck_id && dto.truck_id !== shipment.truck_id) || (dto.driver_id && dto.driver_id !== shipment.driver_id)) {
            if (shipment.shipping_id) {
                throw new common_1.BadRequestException('El envío ya salió a logística; cambia la unidad desde Envíos.');
            }
            shipment = await this.planner.updateShipment(tenantId, shipment.id, {
                ...(dto.truck_id ? { truck_id: dto.truck_id } : {}),
                ...(dto.driver_id ? { driver_id: dto.driver_id } : {}),
            });
        }
        if (shipment.shipping_id) {
            if (shipment.shipping_status !== 'Creado') {
                throw new common_1.BadRequestException(`La unidad de este envío ya está ${shipment.shipping_status ?? 'cerrada'}. Usa "Agregar a un viaje".`);
            }
            const loaded = await this.shippings.markPlannedStopLoaded(shipment.shipping_id, so.id, tenantId);
            const current = loaded ? null : await this.shippings.findOne(shipment.shipping_id, tenantId);
            const nextSeq = (current?.stops?.length ?? 0) + 1;
            if (!loaded)
                await this.shippings.addStops(shipment.shipping_id, { orders: [{ sales_order_id: so.id, stop_sequence: nextSeq }] }, tenantId);
        }
        else {
            if (!shipment.truck_id || !shipment.driver_id) {
                throw new common_1.BadRequestException('Elige la unidad y el chofer del envío para subir la orden.');
            }
            const created = await this.shippings.create({
                shipping_date: shipment.planned_date,
                truck_id: shipment.truck_id,
                driver_id: shipment.driver_id,
                billing_branch_id: shipment.billing_branch_id || job.billing_branch_id,
                notes: shipment.name ? `Envío planeado: ${shipment.name}` : undefined,
                orders: [{ sales_order_id: so.id, stop_sequence: 1 }],
            }, tenantId, actor.userId);
            await this.dataSource.query(`UPDATE planner_shipments SET shipping_id = ?, updated_at = NOW() WHERE id = ? AND tenant_id = ?`, [created.id, shipment.id, tenantId]);
        }
        this.notify(tenantId, job, 'load');
        return this.findOneJob(job.id, tenantId, actor);
    }
    notify(tenantId, job, action) {
        this.realtime.emitToTenant(tenantId, 'control-desk:changed', {
            source: 'warehouse-control',
            action,
            job_id: job?.id ?? null,
            warehouse_ids: [
                ...new Set((job?.tasks ?? []).map((task) => task.warehouse_id).filter(Boolean)),
            ],
        });
    }
    async getBoard(tenantId, actor, filters) {
        await this.releaseStaleOpenPositions(tenantId, actor.userId);
        await this.ensureJobsForOpenOrders(tenantId, actor.userId);
        const scope = await this.resolveScope(tenantId, actor, filters);
        const settings = await this.settingsService.get(tenantId);
        const { search, status, stage, page = 1, limit = 50 } = filters;
        const qb = this.jobRepo
            .createQueryBuilder('job')
            .leftJoinAndSelect('job.sales_order', 'so')
            .leftJoinAndSelect('so.customer', 'customer')
            .leftJoinAndSelect('job.billing_branch', 'billing_branch')
            .leftJoinAndSelect('job.position', 'position')
            .leftJoinAndSelect('job.tasks', 'task')
            .leftJoinAndSelect('task.warehouse', 'warehouse')
            .leftJoinAndSelect('task.lines', 'line')
            .leftJoinAndSelect('line.sales_order_detail', 'detail')
            .leftJoinAndSelect('detail.product', 'product')
            .leftJoinAndSelect('detail.product_uom', 'product_uom')
            .leftJoinAndSelect('product_uom.uom', 'uom')
            .where('job.tenant_id = :tenantId', { tenantId })
            .andWhere('job.status != :cancelled', { cancelled: 'cancelled' })
            .andWhere('so.general_status IN (:...deskStatuses)', {
            deskStatuses: [...sales_order_desk_status_1.SALES_ORDER_DESK_STATUSES],
        });
        if (scope.billingBranchId) {
            qb.andWhere('job.billing_branch_id = :billingBranchId', {
                billingBranchId: scope.billingBranchId,
            });
        }
        if (scope.warehouseIds?.length) {
            qb.andWhere(`EXISTS (
          SELECT 1 FROM control_desk_pick_tasks scoped
          WHERE scoped.job_id = job.id
            AND scoped.warehouse_id IN (:...warehouseIds)
            AND scoped.status != 'cancelled'
        )`, { warehouseIds: scope.warehouseIds });
            if (settings.confirm_assembly_start) {
                qb.andWhere('job.position_id IS NOT NULL');
            }
        }
        if (search) {
            qb.andWhere(`(so.folio LIKE :s
          OR customer.name LIKE :s
          OR customer.lastname LIKE :s
          OR CONCAT(customer.name, ' ', COALESCE(customer.lastname, '')) LIKE :s)`, { s: `%${search}%` });
        }
        qb.orderBy('so.created_at', 'ASC');
        const jobs = await qb.getMany();
        const mappedJobs = jobs.map((job) => this.mapJob(job, scope.warehouseIds));
        await this.attachRedeliveries(mappedJobs);
        await this.attachDeskDates(tenantId, mappedJobs);
        await this.attachPlannerSeq(tenantId, mappedJobs);
        const plannedShipments = settings.planner_shipments
            ? await this.attachPlannedShipments(tenantId, mappedJobs)
            : [];
        const floorJobs = mappedJobs.filter((job) => !!job.position);
        const listed = this.filterJobsByStage(mappedJobs, stage || status);
        const queue = mappedJobs.filter((job) => !job.position && this.isWaitingPallet(job.sales_order?.general_status));
        const paged = listed.slice((page - 1) * limit, page * limit);
        const [stats, positions] = await Promise.all([
            this.buildStats(tenantId, scope),
            scope.billingBranchId
                ? this.listPositionsInternal(tenantId, scope.billingBranchId, floorJobs)
                : [],
        ]);
        return {
            view: scope.view,
            scope_label: scope.scopeLabel,
            assigned_warehouses: scope.assignedWarehouses,
            billing_branches: scope.billingBranches,
            billing_branch_id: scope.billingBranchId,
            settings,
            planned_shipments: plannedShipments,
            stats,
            positions,
            queue,
            jobs: paged,
            total: mappedJobs.length,
            page,
            limit,
            totalPages: Math.ceil(mappedJobs.length / limit) || 0,
        };
    }
    async getStats(tenantId, actor, filters) {
        await this.ensureJobsForOpenOrders(tenantId, actor.userId);
        const scope = await this.resolveScope(tenantId, actor, filters);
        return {
            view: scope.view,
            scope_label: scope.scopeLabel,
            assigned_warehouses: scope.assignedWarehouses,
            billing_branches: scope.billingBranches,
            billing_branch_id: scope.billingBranchId,
            stats: await this.buildStats(tenantId, scope),
        };
    }
    async findOneJob(id, tenantId, actor) {
        const job = await this.loadJobOrFail(id, tenantId);
        const assignments = await this.getAssignedWarehouses(tenantId, actor.userId);
        if (assignments.length && !actor.hasAdminRole) {
            const allowed = new Set(assignments.map((w) => w.id));
            const visible = (job.tasks ?? []).some((task) => allowed.has(task.warehouse_id));
            if (!visible) {
                throw new common_1.ForbiddenException('No tienes acceso a este pedido en Mesa de Control');
            }
            return this.withRedelivery(this.mapJob(job, [...allowed]));
        }
        return this.withRedelivery(this.mapJob(job));
    }
    async assignPosition(jobId, dto, tenantId, actor) {
        this.assertAdminOrUnscoped(actor, await this.getAssignedWarehouses(tenantId, actor.userId));
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const job = await this.loadJobOrFail(jobId, tenantId, qr.manager);
            if (job.status === 'cancelled') {
                throw new common_1.BadRequestException('El pedido de Mesa de Control está cancelado');
            }
            const position = dto.position_id
                ? await this.requirePosition(qr.manager, tenantId, dto.position_id, job.billing_branch_id, 'assembly')
                : await this.nextFreePosition(qr.manager, tenantId, job.billing_branch_id, job.id, 'assembly');
            if (!position) {
                throw new common_1.BadRequestException('No hay posiciones libres en esta sucursal');
            }
            const occupant = await qr.manager.findOne(control_desk_job_entity_1.ControlDeskJob, {
                where: { position_id: position.id },
            });
            if (occupant && occupant.id !== job.id) {
                if (occupant.status === 'cancelled') {
                    await qr.manager.update(control_desk_job_entity_1.ControlDeskJob, { id: occupant.id }, { position_id: null });
                }
                else {
                    throw new common_1.BadRequestException(`La posición ${position.code} ya está ocupada`);
                }
            }
            const orderStatus = job.sales_order?.general_status;
            if ((0, sales_order_desk_status_1.isLockedDeskStatus)(orderStatus)) {
                throw new common_1.BadRequestException('La orden ya está lista para envío y no se puede mover de tarima');
            }
            if (orderStatus === sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED) {
                throw new common_1.BadRequestException('Falta seleccionar el inventario de la orden');
            }
            await qr.manager.update(control_desk_job_entity_1.ControlDeskJob, { id: job.id }, {
                position_id: position.id,
                assembly_started_at: job.assembly_started_at ?? new Date(),
                assembly_started_by: job.assembly_started_by ?? actor.userId,
                updated_by: actor.userId,
            });
            if (job.sales_order &&
                (orderStatus === sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED_PEPS ||
                    orderStatus === sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING)) {
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id: job.sales_order.id, tenant_id: tenantId }, { general_status: sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING, updated_by: actor.userId });
            }
            await this.lifecycle.refreshJobProgress(qr.manager, job.id, actor.userId);
            await qr.commitTransaction();
            this.notify(tenantId, job, 'start-assembly');
            return this.findOneJob(job.id, tenantId, actor);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async clearPosition(jobId, tenantId, actor) {
        this.assertAdminOrUnscoped(actor, await this.getAssignedWarehouses(tenantId, actor.userId));
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const job = await this.loadJobOrFail(jobId, tenantId, qr.manager);
            const orderStatus = job.sales_order?.general_status;
            if ((0, sales_order_desk_status_1.isLockedDeskStatus)(orderStatus)) {
                throw new common_1.BadRequestException('La orden ya está lista para envío y no se puede quitar de la tarima');
            }
            if (!job.position_id) {
                throw new common_1.BadRequestException('La orden no está en una tarima');
            }
            const started = (job.tasks ?? []).some((task) => task.status !== 'pending' && task.status !== 'cancelled');
            if (started) {
                throw new common_1.BadRequestException('Ya empezó el surtido. No se puede quitar de la tarima');
            }
            await qr.manager.update(control_desk_job_entity_1.ControlDeskJob, { id: job.id }, {
                position_id: null,
                assembly_started_at: null,
                assembly_started_by: null,
                updated_by: actor.userId,
            });
            if (job.sales_order && orderStatus === sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING) {
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id: job.sales_order.id, tenant_id: tenantId }, { general_status: sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED_PEPS, updated_by: actor.userId });
            }
            await this.lifecycle.refreshJobProgress(qr.manager, job.id, actor.userId);
            await qr.commitTransaction();
            this.notify(tenantId, job, 'clear-position');
            return this.findOneJob(job.id, tenantId, actor);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async startTask(jobId, taskId, tenantId, actor) {
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const job = await this.loadJobOrFail(jobId, tenantId, qr.manager);
            const task = this.requireTask(job, taskId);
            await this.assertCanActOnWarehouse(tenantId, actor, task.warehouse_id);
            if (task.status !== 'pending' && task.status !== 'in_progress') {
                throw new common_1.BadRequestException(`La tarea del almacén ya está en estado ${task.status}`);
            }
            if (!job.position_id && (await this.settingsService.get(tenantId)).confirm_assembly_start) {
                throw new common_1.BadRequestException('Mesa de Control todavía no inicia el armado de esta orden.');
            }
            if (task.status === 'pending') {
                await qr.manager.update(control_desk_pick_task_entity_1.ControlDeskPickTask, { id: task.id }, {
                    status: 'in_progress',
                    started_at: new Date(),
                    started_by: actor.userId,
                });
            }
            await this.lifecycle.refreshJobProgress(qr.manager, job.id, actor.userId);
            await qr.commitTransaction();
            this.notify(tenantId, job, 'task-start');
            return this.findOneJob(job.id, tenantId, actor);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async completeTask(jobId, taskId, dto, tenantId, actor) {
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const job = await this.loadJobOrFail(jobId, tenantId, qr.manager);
            const task = this.requireTask(job, taskId);
            await this.assertCanActOnWarehouse(tenantId, actor, task.warehouse_id);
            if (control_desk_constants_1.CONTROL_DESK_TERMINAL_TASK_STATUSES.includes(task.status)) {
                throw new common_1.BadRequestException('Esta tarea de almacén ya fue cerrada');
            }
            if (task.status === 'cancelled') {
                throw new common_1.BadRequestException('La tarea está cancelada');
            }
            const pickedById = new Map((dto.lines ?? []).map((line) => [line.id, line.quantity_base_picked]));
            if (dto.lines?.length) {
                const taskLineIds = new Set((task.lines ?? []).map((line) => line.id));
                for (const line of dto.lines) {
                    if (!taskLineIds.has(line.id)) {
                        throw new common_1.BadRequestException('Hay líneas que no pertenecen a esta tarea');
                    }
                }
            }
            const redelivery = await (0, current_delivery_util_1.openRedelivery)(qr.manager, job.sales_order_id);
            let hasShort = false;
            let weightAdjusted = false;
            let openCaptured = false;
            for (const line of task.lines ?? []) {
                const requested = parseFloat(line.quantity_base_requested.toString());
                const picked = dto.lines?.length
                    ? pickedById.has(line.id)
                        ? Number(pickedById.get(line.id))
                        : requested
                    : requested;
                const weighed = isWeightUomName(line.sales_order_detail?.product_uom?.uom?.name);
                const open = requested <= 0.0005;
                if (open) {
                    if (picked < 0)
                        throw new common_1.BadRequestException('La cantidad no puede ser negativa');
                }
                else if (weighed) {
                    if (picked > requested * WEIGHT_MAX_OVER + 0.0005) {
                        throw new common_1.BadRequestException(`El peso de ${line.sales_order_detail?.product?.name ?? 'un producto'} es mucho mayor a lo pedido. Revisa los kilos.`);
                    }
                }
                else if (picked > requested + 0.0005) {
                    throw new common_1.BadRequestException('La cantidad surtida no puede ser mayor a la solicitada');
                }
                const detail = await qr.manager.findOne(sales_order_detail_entity_1.SalesOrderDetail, {
                    where: { id: line.sales_order_detail_id },
                });
                if (!detail) {
                    throw new common_1.NotFoundException('Línea de orden no encontrada');
                }
                const heldRows = await qr.manager.query(`SELECT COALESCE(SUM(a.quantity_allocated), 0) AS held
             FROM inv_s_sales_order_batch_allocations a
             JOIN inv_s_batches b ON b.id = a.inventory_batch_id
            WHERE a.sales_order_detail_id = ? AND b.warehouse_id = ? AND a.delivered_at IS NULL`, [detail.id, task.warehouse_id]);
                const held = Number(heldRows[0]?.held ?? 0);
                const missing = picked - held;
                if (missing > 0.0005) {
                    await this.fulfillmentService.allocateFifo(detail, actor.userId, qr.manager, { warehouseId: task.warehouse_id }, parseFloat(missing.toFixed(3)));
                }
                const short = weighed || open ? picked <= 0.0005 : picked + 0.0005 < requested;
                if (short) {
                    hasShort = true;
                }
                await qr.manager.update(control_desk_pick_line_entity_1.ControlDeskPickLine, { id: line.id }, {
                    quantity_base_picked: parseFloat(picked.toFixed(3)),
                    status: short ? 'short' : 'picked',
                    verify_issue: null,
                    verify_qty: null,
                });
                if (weighed && redelivery) {
                    const detailQty = this.toQty(detail.quantity);
                    const detailBase = this.toQty(detail.quantity_base_uom);
                    const ratio = detailBase > 0 && detailQty > 0 ? detailQty / detailBase : 1;
                    if (picked > 0.0005) {
                        await qr.manager.update(sales_order_redelivery_line_entity_1.SalesOrderRedeliveryLine, { redelivery_id: redelivery.id, sales_order_detail_id: detail.id }, { quantity: parseFloat((picked * ratio).toFixed(3)), quantity_base: parseFloat(picked.toFixed(3)) });
                    }
                }
                else if (open) {
                    const uom = line.sales_order_detail?.product_uom;
                    const factor = uom && !uom.is_base && Number(uom.factor) > 0 ? Number(uom.factor) : 1;
                    await qr.manager.update(sales_order_detail_entity_1.SalesOrderDetail, { id: detail.id }, {
                        quantity: parseFloat((picked / factor).toFixed(3)),
                        quantity_base_uom: parseFloat(picked.toFixed(3)),
                        updated_by: actor.userId,
                    });
                    weightAdjusted = true;
                    openCaptured = true;
                }
                else if (weighed) {
                    const detailQty = this.toQty(detail.quantity);
                    const detailBase = this.toQty(detail.quantity_base_uom);
                    const ordered = detail.quantity_ordered != null ? this.toQty(detail.quantity_ordered) : detailQty;
                    const ratio = detailBase > 0 && detailQty > 0 ? detailQty / detailBase : 1;
                    const delivered = parseFloat((picked * ratio).toFixed(3));
                    if (Math.abs(delivered - detailQty) > 0.0005) {
                        await qr.manager.update(sales_order_detail_entity_1.SalesOrderDetail, { id: detail.id }, {
                            quantity: delivered,
                            quantity_base_uom: parseFloat(picked.toFixed(3)),
                            quantity_ordered: ordered,
                            updated_by: actor.userId,
                        });
                        weightAdjusted = true;
                    }
                }
            }
            if (weightAdjusted) {
                const salesOrders = this.moduleRef.get(sales_order_service_1.SalesOrderService, { strict: false });
                await salesOrders.recomputeTotals(qr, job.sales_order_id, tenantId, actor.userId, {
                    skipCreditCheck: true,
                });
            }
            await qr.manager.update(control_desk_pick_task_entity_1.ControlDeskPickTask, { id: task.id }, {
                status: hasShort ? 'short' : 'picked',
                completed_at: new Date(),
                completed_by: actor.userId,
                started_at: task.started_at ?? new Date(),
                started_by: task.started_by ?? actor.userId,
            });
            await this.lifecycle.refreshJobProgress(qr.manager, job.id, actor.userId);
            await qr.commitTransaction();
            this.logger.log(`Tarea ${task.id} cerrada (${hasShort ? 'short' : 'picked'}) por ${actor.userId}`);
            if (openCaptured) {
                await this.moduleRef
                    .get(sales_order_service_1.SalesOrderService, { strict: false })
                    .captureWeighedCharge(job.sales_order_id, tenantId, actor.userId);
            }
            this.notify(tenantId, job, 'task-complete');
            return this.findOneJob(job.id, tenantId, actor);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async assemble(jobId, tenantId, actor) {
        this.assertAdminOrUnscoped(actor, await this.getAssignedWarehouses(tenantId, actor.userId));
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const job = await this.loadJobOrFail(jobId, tenantId, qr.manager);
            this.assertTasksTerminal(job);
            const positionCount = await qr.manager.count(control_desk_position_entity_1.ControlDeskPosition, {
                where: {
                    tenant_id: tenantId,
                    billing_branch_id: job.billing_branch_id,
                    is_active: true,
                },
            });
            if (positionCount > 0 && !job.position_id) {
                throw new common_1.BadRequestException('Asigna una posición de piso antes de marcar armando');
            }
            const nextStatus = job.status === 'assembling' || job.status === 'assembled'
                ? 'assembled'
                : 'assembling';
            await qr.manager.update(control_desk_job_entity_1.ControlDeskJob, { id: job.id }, { status: nextStatus, updated_by: actor.userId });
            await qr.commitTransaction();
            this.notify(tenantId, job, 'assemble');
            return this.findOneJob(job.id, tenantId, actor);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async corroborate(jobId, dto, tenantId, actor) {
        this.assertAdminOrUnscoped(actor, await this.getAssignedWarehouses(tenantId, actor.userId));
        const settings = await this.settingsService.get(tenantId);
        const preview = await this.loadJobOrFail(jobId, tenantId);
        const redelivery = await (0, current_delivery_util_1.openRedelivery)(this.dataSource.manager, preview.sales_order_id);
        const plan = settings.backorder_on_shortage && !redelivery ? this.shortagePlan(preview, dto) : [];
        let backorder = null;
        if (plan.length) {
            if (preview.sales_order?.general_status !== sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING) {
                throw new common_1.BadRequestException(`La orden no está pendiente de corroboración (estado: ${preview.sales_order?.general_status ?? '—'})`);
            }
            this.assertTasksTerminal(preview);
            backorder = await this.createBackorder(preview.sales_order_id, plan, tenantId, actor.userId);
        }
        let allMoved = false;
        let releasedStock = false;
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const job = await this.loadJobOrFail(jobId, tenantId, qr.manager);
            this.assertTasksTerminal(job);
            const so = job.sales_order;
            if (!so || so.general_status !== sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING) {
                throw new common_1.BadRequestException(`La orden no está pendiente de corroboración (estado: ${so?.general_status ?? '—'})`);
            }
            const positionCount = await qr.manager.count(control_desk_position_entity_1.ControlDeskPosition, {
                where: {
                    tenant_id: tenantId,
                    billing_branch_id: job.billing_branch_id,
                    is_active: true,
                },
            });
            const assemblyReady = job.status === 'assembling' ||
                job.status === 'assembled' ||
                job.status === 'waiting_assembly';
            if (!plan.length || !plan.every((item) => item.keepBase <= 0.0005)) {
                if (positionCount > 0 && !job.position_id && job.status !== 'assembled') {
                    throw new common_1.BadRequestException('Asigna una posición de piso antes de marcarla armada');
                }
                if (!assemblyReady) {
                    throw new common_1.BadRequestException('La orden todavía tiene almacenes pendientes de surtir');
                }
            }
            if (redelivery) {
                await this.trimRedelivery(qr, redelivery, this.shortagePlan(job, {}), so, actor.userId);
            }
            let notes = dto.notes !== undefined ? dto.notes : so.notes;
            if (plan.length && backorder) {
                const result = await this.applyShortage(qr, so, plan, backorder, tenantId, actor.userId);
                allMoved = result.allMoved;
                releasedStock = result.released;
                const line = `Faltante: ${shortageSummary(plan)} → ${backorder.folio}.`;
                notes = notes?.trim() ? `${notes.trim()}\n${line}` : line;
            }
            if (allMoved) {
                await this.lifecycle.cancelJob(qr.manager, job, actor.userId);
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id, tenant_id: tenantId }, { notes, updated_by: actor.userId });
            }
            else {
                await qr.manager.update(control_desk_job_entity_1.ControlDeskJob, { id: job.id }, {
                    status: 'assembled',
                    updated_by: actor.userId,
                });
                await qr.manager.update(sales_order_entity_1.SalesOrder, { id: so.id, tenant_id: tenantId }, {
                    general_status: sales_order_desk_status_1.SALES_ORDER_STATUS_READY_TO_SHIP,
                    corroborated_by: actor.userId,
                    corroborated_at: new Date(),
                    notes,
                    updated_by: actor.userId,
                });
            }
            await qr.commitTransaction();
            this.logger.log(`OV ${so.folio} corroborada en Mesa de Control por ${actor.userId}${backorder ? ` (faltante → ${backorder.folio})` : ''}`);
            this.notify(tenantId, job, 'corroborate');
        }
        catch (err) {
            await qr.rollbackTransaction();
            if (backorder) {
                const salesOrders = this.moduleRef.get(sales_order_service_1.SalesOrderService, { strict: false });
                await salesOrders.cancel(backorder.id, tenantId, actor.userId).catch(() => undefined);
            }
            throw err;
        }
        finally {
            await qr.release();
        }
        const salesOrders = this.moduleRef.get(sales_order_service_1.SalesOrderService, { strict: false });
        if (allMoved) {
            await salesOrders.cancel(preview.sales_order_id, tenantId, actor.userId);
        }
        if (backorder && releasedStock) {
            await salesOrders.holdCreatedOrder(backorder.id, tenantId, actor.userId).catch(() => undefined);
        }
        const result = allMoved ? null : await this.findOneJob(jobId, tenantId, actor);
        return backorder
            ? { ...(result ?? {}), backorder: { id: backorder.id, folio: backorder.folio }, original_cancelled: allMoved }
            : result;
    }
    async trimRedelivery(qr, redelivery, plan, so, userId) {
        if (!plan.length)
            return;
        const lines = new Map(redelivery.lines.map((line) => [line.sales_order_detail_id, line]));
        const folio = (0, current_delivery_util_1.deliveryFolio)(so.folio, redelivery.number);
        for (const item of plan) {
            const line = lines.get(item.detail.id);
            if (!line)
                continue;
            const total = this.toQty(line.quantity) + this.toQty(line.missing_quantity);
            const totalBase = this.toQty(line.quantity_base) + this.toQty(line.missing_quantity_base);
            const base = Math.min(item.pickedBase, totalBase);
            const quantity = totalBase > 0 ? parseFloat(((base * total) / totalBase).toFixed(3)) : 0;
            line.quantity = quantity;
            line.quantity_base = parseFloat(base.toFixed(3));
            line.missing_quantity = parseFloat((total - quantity).toFixed(3));
            line.missing_quantity_base = parseFloat((totalBase - base).toFixed(3));
            const rows = await qr.manager.query(`SELECT COALESCE(SUM(a.quantity_allocated), 0) AS held
           FROM inv_s_sales_order_batch_allocations a WHERE a.sales_order_detail_id = ? AND a.delivered_at IS NULL`, [item.detail.id]);
            const writeOff = Math.max(0, Number(rows[0]?.held ?? 0) - base);
            await this.fulfillmentService.trimAllocations(item.detail.id, writeOff, 0, qr.manager, userId, `Faltante al verificar ${folio}`);
            await qr.manager.update(sales_order_redelivery_line_entity_1.SalesOrderRedeliveryLine, { id: line.id }, {
                quantity: line.quantity,
                quantity_base: line.quantity_base,
                missing_quantity: line.missing_quantity,
                missing_quantity_base: line.missing_quantity_base,
            });
        }
        if (!redelivery.lines.some((line) => this.toQty(line.quantity) > 0.0005)) {
            throw new common_1.BadRequestException(`${folio}: no salió ningún producto. Regrésala al almacén para completarla.`);
        }
    }
    shortagePlan(job, dto) {
        const decisions = new Map((dto.shortages ?? []).map((row) => [row.sales_order_detail_id, !!row.move_all]));
        const byDetail = new Map();
        for (const task of job.tasks ?? []) {
            if (task.status === 'cancelled')
                continue;
            for (const line of task.lines ?? []) {
                const detail = line.sales_order_detail;
                if (!detail)
                    continue;
                const requested = this.toQty(line.quantity_base_requested);
                const picked = line.quantity_base_picked != null
                    ? this.toQty(line.quantity_base_picked)
                    : line.status === 'short'
                        ? 0
                        : requested;
                const current = byDetail.get(detail.id);
                if (current) {
                    current.requestedBase += requested;
                    current.pickedBase += picked;
                }
                else {
                    byDetail.set(detail.id, {
                        detail,
                        requestedBase: requested,
                        pickedBase: picked,
                        keepBase: 0,
                        missingBase: 0,
                        missingQty: 0,
                        orderedQty: 0,
                        ratio: 1,
                        weighed: isWeightUomName(detail.product_uom?.uom?.name),
                        moveAll: false,
                        label: '',
                    });
                }
            }
        }
        const plan = [];
        for (const item of byDetail.values()) {
            const short = item.weighed
                ? item.pickedBase <= 0.0005
                : item.pickedBase + 0.0005 < item.requestedBase;
            if (!short)
                continue;
            const detail = item.detail;
            item.orderedQty =
                detail.quantity_ordered != null && this.toQty(detail.quantity_ordered) > 0
                    ? this.toQty(detail.quantity_ordered)
                    : this.toQty(detail.quantity);
            item.ratio = item.requestedBase > 0 ? item.orderedQty / item.requestedBase : 1;
            item.moveAll = item.weighed ? true : decisions.get(detail.id) === true;
            item.keepBase = item.moveAll ? 0 : Math.max(0, item.pickedBase);
            item.missingBase = parseFloat((item.requestedBase - item.keepBase).toFixed(3));
            item.missingQty = parseFloat((item.missingBase * item.ratio).toFixed(3));
            const uom = detail.product_uom?.uom?.name ?? '';
            item.label = `${detail.product?.name ?? 'Producto'} ${formatQty(item.missingQty)}${uom ? ` ${uom}` : ''}`;
            if (item.missingQty > 0.0005)
                plan.push(item);
        }
        return plan;
    }
    async createBackorder(salesOrderId, plan, tenantId, userId) {
        const so = await this.soRepo.findOne({ where: { id: salesOrderId, tenant_id: tenantId } });
        if (!so)
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        const salesOrders = this.moduleRef.get(sales_order_service_1.SalesOrderService, { strict: false });
        let created;
        try {
            created = await salesOrders.create({
                fiscal_configuration_id: so.fiscal_configuration_id,
                billing_branch_id: so.billing_branch_id ?? undefined,
                customer_id: so.customer_id,
                expected_delivery_time: so.expected_delivery_time ?? null,
                sales_order_type: 'MANUAL',
                sale_scope: so.sale_scope,
                requires_selection_assembly: true,
                for_shipping: !!so.for_shipping,
                requires_shipping: !!so.for_shipping,
                currency: so.currency === 'USD' ? 'USD' : 'MXN',
                notes: `Faltante de ${so.folio}: ${shortageSummary(plan)}.`,
                line_items: plan.map((item) => ({
                    product_id: item.detail.product_id,
                    product_uom_id: item.detail.product_uom_id,
                    quantity: item.missingQty,
                    unit_price: this.toQty(item.detail.unit_price),
                    discount_percentage: this.toQty(item.detail.discount_percentage),
                    ...(item.detail.custom_description ? { custom_description: item.detail.custom_description } : {}),
                    ...(item.detail.measure != null ? { measure: Number(item.detail.measure) } : {}),
                })),
            }, tenantId, userId);
        }
        catch (error) {
            throw new common_1.BadRequestException(`No se pudo crear la orden por faltante: ${error.message}`);
        }
        await this.soRepo.update({ id: created.id, tenant_id: tenantId }, { backorder_of_id: so.id, backorder_reason: 'shortage', delivery_date_pending: true });
        this.realtime.emitToTenant(tenantId, 'sales-order:backorder', {
            id: created.id,
            folio: created.folio,
            parent_folio: so.folio,
            products: plan.length,
        });
        return created;
    }
    async applyShortage(qr, so, plan, backorder, tenantId, userId) {
        let released = false;
        const note = `Faltante en verificación ${so.folio} → ${backorder.folio}`;
        for (const item of plan) {
            const rows = await qr.manager.query(`SELECT COALESCE(SUM(quantity_allocated), 0) AS held
           FROM inv_s_sales_order_batch_allocations WHERE sales_order_detail_id = ? AND delivered_at IS NULL`, [item.detail.id]);
            const held = Number(rows[0]?.held ?? 0);
            const picked = Math.min(held, item.pickedBase);
            const writeOff = Math.max(0, held - picked);
            const release = Math.max(0, picked - item.keepBase);
            if (release > 0.0005)
                released = true;
            await this.fulfillmentService.trimAllocations(item.detail.id, writeOff, release, qr.manager, userId, note);
            if (item.keepBase <= 0.0005) {
                await qr.manager.delete(sales_order_detail_entity_1.SalesOrderDetail, { id: item.detail.id });
            }
            else {
                await qr.manager.update(sales_order_detail_entity_1.SalesOrderDetail, { id: item.detail.id }, {
                    quantity: parseFloat((item.keepBase * item.ratio).toFixed(3)),
                    quantity_base_uom: parseFloat(item.keepBase.toFixed(3)),
                    quantity_ordered: item.orderedQty,
                    updated_by: userId,
                });
            }
        }
        const remaining = await qr.manager.count(sales_order_detail_entity_1.SalesOrderDetail, { where: { sales_order_id: so.id } });
        if (remaining > 0) {
            const salesOrders = this.moduleRef.get(sales_order_service_1.SalesOrderService, { strict: false });
            await salesOrders.recomputeTotals(qr, so.id, tenantId, userId, { skipCreditCheck: true });
        }
        return { allMoved: remaining === 0, released };
    }
    async returnTask(jobId, taskId, dto, tenantId, actor) {
        this.assertAdminOrUnscoped(actor, await this.getAssignedWarehouses(tenantId, actor.userId));
        const qr = this.dataSource.createQueryRunner();
        await qr.connect();
        await qr.startTransaction();
        try {
            const job = await this.loadJobOrFail(jobId, tenantId, qr.manager);
            const task = this.requireTask(job, taskId);
            const so = job.sales_order;
            if (!so || so.general_status !== sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING) {
                throw new common_1.BadRequestException('La orden ya se verificó: no se puede regresar al almacén.');
            }
            if (!control_desk_constants_1.CONTROL_DESK_TERMINAL_TASK_STATUSES.includes(task.status)) {
                throw new common_1.BadRequestException('Ese almacén todavía no termina de surtir.');
            }
            const issues = new Map((dto.lines ?? []).map((line) => [line.id, line.issue]));
            const issueQty = new Map((dto.lines ?? [])
                .filter((line) => line.issue !== 'qty' && Number(line.qty) > 0)
                .map((line) => [line.id, Number(line.qty).toFixed(4)]));
            const lineIds = new Set((task.lines ?? []).map((line) => line.id));
            for (const id of issues.keys()) {
                if (!lineIds.has(id)) {
                    throw new common_1.BadRequestException('Hay productos que no son de ese almacén');
                }
            }
            if (!issues.size && !dto.notes?.trim()) {
                throw new common_1.BadRequestException('Marca qué producto no coincide o escribe una nota.');
            }
            await qr.manager.update(control_desk_pick_task_entity_1.ControlDeskPickTask, { id: task.id }, {
                status: 'in_progress',
                completed_at: null,
                completed_by: null,
                return_note: dto.notes?.trim() || null,
                returned_at: new Date(),
                returned_by: actor.userId,
                return_count: (task.return_count ?? 0) + 1,
            });
            for (const line of task.lines ?? []) {
                await qr.manager.update(control_desk_pick_line_entity_1.ControlDeskPickLine, { id: line.id }, { status: 'pending', verify_issue: issues.get(line.id) ?? null, verify_qty: issueQty.get(line.id) ?? null });
            }
            await this.lifecycle.refreshJobProgress(qr.manager, job.id, actor.userId);
            await qr.commitTransaction();
            this.logger.log(`Tarea ${task.id} regresada por verificación (${so.folio}) por ${actor.userId}`);
            this.notify(tenantId, job, 'task-return');
            return this.findOneJob(job.id, tenantId, actor);
        }
        catch (err) {
            await qr.rollbackTransaction();
            throw err;
        }
        finally {
            await qr.release();
        }
    }
    async listPositions(tenantId, query) {
        const positions = await this.positionRepo.find({
            where: {
                tenant_id: tenantId,
                billing_branch_id: query.billing_branch_id,
                ...(query.include_inactive ? {} : { is_active: true }),
            },
            order: { sort_order: 'ASC', row: 'ASC', col: 'ASC', code: 'ASC' },
        });
        const jobs = await this.jobRepo.find({
            where: {
                tenant_id: tenantId,
                billing_branch_id: query.billing_branch_id,
            },
            relations: ['sales_order', 'sales_order.customer', 'tasks', 'tasks.warehouse'],
        });
        const mappedJobs = jobs
            .filter((job) => job.status !== 'cancelled')
            .map((job) => this.mapJob(job));
        await this.attachRedeliveries(mappedJobs);
        return this.listPositionsInternal(tenantId, query.billing_branch_id, mappedJobs, positions);
    }
    async createPosition(tenantId, dto) {
        await this.assertBranch(tenantId, dto.billing_branch_id);
        const exists = await this.positionRepo.findOne({
            where: {
                tenant_id: tenantId,
                billing_branch_id: dto.billing_branch_id,
                code: dto.code.trim(),
            },
        });
        if (exists) {
            throw new common_1.BadRequestException(`Ya existe la posición ${dto.code} en esta sucursal`);
        }
        const position = this.positionRepo.create({
            id: (0, uuid_1.v4)(),
            tenant_id: tenantId,
            billing_branch_id: dto.billing_branch_id,
            code: dto.code.trim(),
            name: dto.name?.trim() || null,
            row: dto.row ?? 0,
            col: dto.col ?? 0,
            sort_order: dto.sort_order ?? 0,
            is_active: dto.is_active ?? true,
            kind: dto.kind ?? 'assembly',
        });
        return this.positionRepo.save(position);
    }
    async updatePosition(id, tenantId, dto) {
        const position = await this.positionRepo.findOne({
            where: { id, tenant_id: tenantId },
        });
        if (!position) {
            throw new common_1.NotFoundException('Posición no encontrada');
        }
        if (dto.code && dto.code.trim() !== position.code) {
            const exists = await this.positionRepo.findOne({
                where: {
                    tenant_id: tenantId,
                    billing_branch_id: position.billing_branch_id,
                    code: dto.code.trim(),
                },
            });
            if (exists) {
                throw new common_1.BadRequestException(`Ya existe la posición ${dto.code} en esta sucursal`);
            }
            position.code = dto.code.trim();
        }
        if (dto.name !== undefined) {
            position.name = dto.name?.trim() || null;
        }
        if (dto.row !== undefined) {
            position.row = dto.row;
        }
        if (dto.col !== undefined) {
            position.col = dto.col;
        }
        if (dto.sort_order !== undefined) {
            position.sort_order = dto.sort_order;
        }
        if (dto.is_active !== undefined) {
            position.is_active = dto.is_active;
        }
        if (dto.kind !== undefined) {
            position.kind = dto.kind;
        }
        return this.positionRepo.save(position);
    }
    async deletePosition(id, tenantId) {
        const position = await this.positionRepo.findOne({
            where: { id, tenant_id: tenantId },
        });
        if (!position) {
            throw new common_1.NotFoundException('Posición no encontrada');
        }
        const occupant = await this.jobRepo.findOne({
            where: { position_id: id },
        });
        if (occupant && occupant.status !== 'cancelled') {
            throw new common_1.BadRequestException('No se puede eliminar una posición ocupada');
        }
        if (occupant) {
            await this.jobRepo.update({ id: occupant.id }, { position_id: null });
        }
        await this.positionRepo.remove(position);
        return { id, deleted: true };
    }
    async getSalesOrderSummary(salesOrderId, tenantId) {
        const job = await this.jobRepo.findOne({
            where: { tenant_id: tenantId, sales_order_id: salesOrderId },
            relations: [
                'position',
                'tasks',
                'tasks.warehouse',
                'tasks.lines',
                'tasks.lines.sales_order_detail',
                'tasks.lines.sales_order_detail.product',
                'tasks.lines.sales_order_detail.product_uom',
                'tasks.lines.sales_order_detail.product_uom.uom',
            ],
        });
        if (!job || job.status === 'cancelled') {
            return null;
        }
        return this.mapJob(job);
    }
    async ensureJobsForOpenOrders(tenantId, userId) {
        const orphans = await this.soRepo
            .createQueryBuilder('so')
            .leftJoin(control_desk_job_entity_1.ControlDeskJob, 'job', 'job.sales_order_id = so.id AND job.status != :cancelled', { cancelled: 'cancelled' })
            .leftJoinAndSelect('so.line_items', 'line_items')
            .where('so.tenant_id = :tenantId', { tenantId })
            .andWhere('so.general_status IN (:...openDesk)', {
            openDesk: [sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED_PEPS, sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING],
        })
            .andWhere('so.requires_selection_assembly = 1')
            .andWhere('job.id IS NULL')
            .getMany();
        for (const so of orphans) {
            const qr = this.dataSource.createQueryRunner();
            await qr.connect();
            await qr.startTransaction();
            try {
                await this.lifecycle.syncJobForSalesOrder(qr.manager, {
                    tenantId,
                    userId,
                    salesOrder: so,
                    details: so.line_items ?? [],
                    requiresSelection: true,
                });
                await qr.commitTransaction();
            }
            catch (err) {
                await qr.rollbackTransaction();
                this.logger.warn(`No se pudo crear job para OV ${so.folio}: ${err.message}`);
            }
            finally {
                await qr.release();
            }
        }
    }
    async resolveScope(tenantId, actor, filters) {
        const assignedWarehouses = await this.getAssignedWarehouses(tenantId, actor.userId);
        const isWarehouseUser = assignedWarehouses.length > 0 && !actor.hasAdminRole;
        const view = filters.view === 'warehouse' && assignedWarehouses.length
            ? 'warehouse'
            : isWarehouseUser
                ? 'warehouse'
                : 'admin';
        let warehouseIds = null;
        if (view === 'warehouse') {
            warehouseIds = assignedWarehouses.map((w) => w.id);
            if (filters.warehouse_id) {
                if (!warehouseIds.includes(filters.warehouse_id)) {
                    throw new common_1.ForbiddenException('No puedes consultar un almacén que no tienes asignado');
                }
                warehouseIds = [filters.warehouse_id];
            }
        }
        else if (filters.warehouse_id) {
            warehouseIds = [filters.warehouse_id];
        }
        const billingBranches = this.uniqueBranches(assignedWarehouses);
        const allowedBranchIds = new Set(billingBranches.map((b) => b.id));
        let billingBranchId = filters.billing_branch_id ?? null;
        if (view === 'warehouse') {
            if (billingBranchId && !allowedBranchIds.has(billingBranchId)) {
                throw new common_1.ForbiddenException('No puedes consultar una sucursal fuera de tus almacenes');
            }
            if (!billingBranchId && billingBranches.length === 1) {
                billingBranchId = billingBranches[0].id;
            }
        }
        const warehouseNames = assignedWarehouses.map((w) => w.name).filter(Boolean);
        const scopeLabel = view === 'warehouse'
            ? warehouseNames.join(' · ') || null
            : null;
        return {
            view,
            billingBranchId,
            billingBranches: view === 'warehouse' ? billingBranches : [],
            warehouseIds,
            assignedWarehouses,
            scopeLabel,
        };
    }
    uniqueBranches(assignedWarehouses) {
        const map = new Map();
        for (const warehouse of assignedWarehouses) {
            const branch = warehouse.billing_branch;
            if (branch?.id && !map.has(branch.id)) {
                map.set(branch.id, branch);
            }
        }
        return [...map.values()];
    }
    formatBranch(branch) {
        if (!branch) {
            return null;
        }
        return {
            id: branch.id,
            code: branch.code,
            display_name: [branch.code, branch.city].filter(Boolean).join(' — '),
        };
    }
    async getAssignedWarehouses(tenantId, userId) {
        const rows = await this.assignmentRepo.find({
            where: { tenant_id: tenantId, user_id: userId },
            relations: ['warehouse', 'warehouse.billing_branch'],
        });
        return rows
            .filter((row) => row.warehouse)
            .map((row) => ({
            id: row.warehouse.id,
            name: row.warehouse.name,
            code: row.warehouse.code,
            billing_branch_id: row.warehouse.billing_branch_id,
            billing_branch: this.formatBranch(row.warehouse.billing_branch),
        }));
    }
    async buildStats(tenantId, scope) {
        const empty = {
            in_desk: 0,
            queue: 0,
            created: 0,
            created_peps: 0,
            selecting: 0,
            ready_to_ship: 0,
            on_truck: 0,
            released: 0,
            picking: 0,
            waiting_assembly: 0,
            assembling: 0,
            assembled: 0,
            assembled_today: 0,
            with_shortage: 0,
            positions_free: 0,
            positions_occupied: 0,
            warehouse: {
                pending: 0,
                in_progress: 0,
                picked_today: 0,
            },
        };
        const jobQb = this.jobRepo
            .createQueryBuilder('job')
            .innerJoinAndSelect('job.sales_order', 'so')
            .where('job.tenant_id = :tenantId', { tenantId })
            .andWhere('job.status != :cancelled', { cancelled: 'cancelled' })
            .andWhere('so.general_status IN (:...deskStatuses)', {
            deskStatuses: [...sales_order_desk_status_1.SALES_ORDER_DESK_STATUSES],
        });
        if (scope.billingBranchId) {
            jobQb.andWhere('job.billing_branch_id = :billingBranchId', {
                billingBranchId: scope.billingBranchId,
            });
        }
        if (scope.warehouseIds?.length) {
            jobQb.andWhere(`EXISTS (
          SELECT 1 FROM control_desk_pick_tasks scoped
          WHERE scoped.job_id = job.id
            AND scoped.warehouse_id IN (:...warehouseIds)
        )`, { warehouseIds: scope.warehouseIds });
        }
        const jobs = await jobQb.getMany();
        const stats = { ...empty, warehouse: { ...empty.warehouse } };
        for (const job of jobs) {
            const bucket = this.deskBucket(job.sales_order?.general_status, !!job.position_id, job.status);
            if (bucket === 'created')
                stats.created += 1;
            else if (bucket === 'peps')
                stats.created_peps += 1;
            else if (bucket === 'selecting')
                stats.selecting += 1;
            else if (bucket === 'ready')
                stats.ready_to_ship += 1;
            else if (bucket === 'truck')
                stats.on_truck += 1;
            const onDesk = bucket === 'created' || bucket === 'peps' || bucket === 'selecting';
            const stage = this.stageOf(job.status, !!job.position_id);
            if (onDesk) {
                stats.in_desk += 1;
                if (stage === 'queue')
                    stats.queue += 1;
                else if (stage === 'picking')
                    stats.picking += 1;
                else if (stage === 'assembling') {
                    stats.assembling += 1;
                    if (job.status === 'waiting_assembly')
                        stats.waiting_assembly += 1;
                }
                if (job.has_shortage)
                    stats.with_shortage += 1;
            }
            if (bucket === 'ready' || job.status === 'assembled') {
                stats.assembled += 1;
                if (this.isSameLocalDay(job.updated_at))
                    stats.assembled_today += 1;
            }
        }
        stats.released = stats.queue;
        if (scope.billingBranchId) {
            const positions = await this.positionRepo.find({
                where: {
                    tenant_id: tenantId,
                    billing_branch_id: scope.billingBranchId,
                    is_active: true,
                },
            });
            const occupiedIds = new Set(jobs.filter((job) => job.position_id).map((job) => job.position_id));
            stats.positions_occupied = positions.filter((p) => occupiedIds.has(p.id)).length;
            stats.positions_free = Math.max(positions.length - stats.positions_occupied, 0);
        }
        const taskQb = this.taskRepo
            .createQueryBuilder('task')
            .innerJoin('task.job', 'job')
            .innerJoin('job.sales_order', 'so')
            .where('task.tenant_id = :tenantId', { tenantId })
            .andWhere('job.status != :cancelled', { cancelled: 'cancelled' })
            .andWhere('so.general_status IN (:...openDesk)', {
            openDesk: [sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED_PEPS, sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING],
        });
        if (scope.billingBranchId) {
            taskQb.andWhere('job.billing_branch_id = :billingBranchId', {
                billingBranchId: scope.billingBranchId,
            });
        }
        if (scope.warehouseIds?.length) {
            taskQb.andWhere('task.warehouse_id IN (:...warehouseIds)', {
                warehouseIds: scope.warehouseIds,
            });
        }
        const tasks = await taskQb.getMany();
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        stats.warehouse.pending = tasks.filter((t) => t.status === 'pending').length;
        stats.warehouse.in_progress = tasks.filter((t) => t.status === 'in_progress').length;
        stats.warehouse.picked_today = tasks.filter((t) => control_desk_constants_1.CONTROL_DESK_TERMINAL_TASK_STATUSES.includes(t.status) &&
            t.completed_at &&
            t.completed_at >= startOfDay).length;
        return stats;
    }
    async listPositionsInternal(_tenantId, billingBranchId, jobs, positions) {
        const catalog = positions ??
            (await this.positionRepo.find({
                where: {
                    tenant_id: _tenantId,
                    billing_branch_id: billingBranchId,
                    is_active: true,
                },
                order: { sort_order: 'ASC', row: 'ASC', col: 'ASC', code: 'ASC' },
            }));
        const byPosition = new Map(jobs.filter((j) => j.position).map((j) => [j.position.id, j]));
        return catalog.map((position) => ({
            id: position.id,
            code: position.code,
            name: position.name,
            row: position.row,
            col: position.col,
            sort_order: position.sort_order,
            is_active: Boolean(position.is_active),
            kind: position.kind ?? 'assembly',
            occupied: byPosition.has(position.id),
            job: byPosition.get(position.id) ?? null,
        }));
    }
    async releaseStaleOpenPositions(tenantId, userId) {
        await this.dataSource.query(`
      UPDATE control_desk_jobs job
      INNER JOIN inv_s_sales_orders so ON so.id = job.sales_order_id
      SET job.position_id = NULL, job.stored_at = NULL
      WHERE job.tenant_id = ?
        AND job.position_id IS NOT NULL
        AND so.general_status NOT IN (?)
      `, [tenantId, [sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED_PEPS, sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING, sales_order_desk_status_1.SALES_ORDER_STATUS_READY_TO_SHIP, 'Lista para entrega']]);
        const today = (0, planner_week_util_1.todayInTimeZone)(new Date());
        const jobs = await this.jobRepo
            .createQueryBuilder('job')
            .leftJoinAndSelect('job.sales_order', 'so')
            .where('job.tenant_id = :tenantId', { tenantId })
            .andWhere('job.position_id IS NOT NULL')
            .andWhere('job.status NOT IN (:...closed)', { closed: ['cancelled', 'assembled'] })
            .andWhere('so.general_status NOT IN (:...done)', {
            done: ['Lista para envío', 'Lista para entrega', 'En camión', 'En Camino'],
        })
            .getMany();
        if (!jobs.length)
            return;
        const days = await this.loadDeskDays(tenantId, jobs.map((job) => job.sales_order_id).filter((id) => !!id));
        for (const job of jobs) {
            const day = job.sales_order_id ? days.get(job.sales_order_id) ?? null : null;
            if (!day || day >= today)
                continue;
            await this.jobRepo.update({ id: job.id }, { position_id: null, updated_by: userId });
            if (job.sales_order?.general_status === sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING && job.sales_order.id) {
                await this.soRepo.update({ id: job.sales_order.id, tenant_id: tenantId }, { general_status: sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED_PEPS, updated_by: userId });
            }
            await this.lifecycle.refreshJobProgress(this.dataSource.manager, job.id, userId);
        }
    }
    async attachRedeliveries(jobs) {
        const open = await (0, current_delivery_util_1.openRedeliveriesByOrder)(this.dataSource.manager, jobs.map((job) => job.sales_order_id));
        for (const job of jobs) {
            const number = open.get(job.sales_order_id)?.number;
            if (!number)
                continue;
            job.redelivery_number = number;
            job.folio = (0, current_delivery_util_1.deliveryFolio)(job.folio, number);
            if (job.sales_order)
                job.sales_order.folio = (0, current_delivery_util_1.deliveryFolio)(job.sales_order.folio, number);
        }
    }
    async withRedelivery(job) {
        await this.attachRedeliveries([job]);
        return job;
    }
    async attachDeskDates(tenantId, jobs) {
        const ids = jobs.map((job) => job.sales_order_id).filter((id) => !!id);
        const days = await this.loadDeskDays(tenantId, ids);
        for (const job of jobs) {
            job.desk_date = job.sales_order_id ? days.get(job.sales_order_id) ?? null : null;
        }
    }
    async loadDeskDays(tenantId, salesOrderIds) {
        const map = new Map();
        const ids = [...new Set(salesOrderIds)];
        if (!ids.length)
            return map;
        const rows = await this.dataSource.query(`SELECT so.id AS sales_order_id,
              DATE_FORMAT(pp.planned_date, '%Y-%m-%d') AS planned_date,
              IF(pp.id IS NULL, 0, 1) AS has_placement,
              DATE_FORMAT(COALESCE(so.estimated_delivery_date, so.expected_delivery_date), '%Y-%m-%d') AS tentative_date
       FROM inv_s_sales_orders so
       LEFT JOIN planner_placements pp
         ON pp.sales_order_id = so.id AND pp.tenant_id = so.tenant_id
       WHERE so.tenant_id = ? AND so.id IN (${ids.map(() => '?').join(',')})`, [tenantId, ...ids]);
        for (const row of rows) {
            map.set(row.sales_order_id, this.resolveDeskDay(row));
        }
        return map;
    }
    async attachPlannerSeq(tenantId, jobs) {
        for (const job of jobs)
            job.planner_seq = null;
        const dates = [...new Set(jobs.map((job) => job.desk_date).filter((day) => !!day))];
        if (!dates.length)
            return;
        const rows = await this.dataSource.query(`SELECT so.id AS sales_order_id,
              so.folio,
              pp.sort_order,
              DATE_FORMAT(pp.planned_date, '%Y-%m-%d') AS planned_date,
              IF(pp.id IS NULL, 0, 1) AS has_placement,
              DATE_FORMAT(COALESCE(so.estimated_delivery_date, so.expected_delivery_date), '%Y-%m-%d') AS tentative_date
       FROM inv_s_sales_orders so
       LEFT JOIN planner_placements pp
         ON pp.sales_order_id = so.id AND pp.tenant_id = so.tenant_id
       WHERE so.tenant_id = ?
         AND so.for_shipping = 1
         AND so.general_status IN (${planner_week_util_1.PLANNER_ELIGIBLE_STATUSES.map(() => '?').join(',')})
         AND (
           pp.planned_date IN (${dates.map(() => '?').join(',')})
           OR (
             pp.id IS NULL
             AND DATE(COALESCE(so.estimated_delivery_date, so.expected_delivery_date)) IN (${dates.map(() => '?').join(',')})
           )
         )`, [tenantId, ...planner_week_util_1.PLANNER_ELIGIBLE_STATUSES, ...dates, ...dates]);
        const byDay = new Map();
        for (const row of rows) {
            const day = this.resolveDeskDay(row);
            if (!day || !dates.includes(day))
                continue;
            const list = byDay.get(day) ?? [];
            const sort = row.sort_order == null || row.sort_order === ''
                ? Number.MAX_SAFE_INTEGER
                : Number(row.sort_order);
            list.push({ id: row.sales_order_id, folio: row.folio || '', sort });
            byDay.set(day, list);
        }
        const seq = new Map();
        for (const list of byDay.values()) {
            list.sort((a, b) => a.sort - b.sort || a.folio.localeCompare(b.folio, 'es'));
            list.forEach((item, index) => seq.set(item.id, index + 1));
        }
        for (const job of jobs) {
            job.planner_seq = job.sales_order_id ? seq.get(job.sales_order_id) ?? null : null;
        }
    }
    async attachPlannedShipments(tenantId, jobs) {
        const ids = [...new Set(jobs.map((job) => job.sales_order_id).filter((id) => !!id))];
        if (ids.length) {
            const rows = await this.dataSource.query(`SELECT sales_order_id, planner_shipment_id FROM planner_placements WHERE tenant_id = ? AND sales_order_id IN (?)`, [tenantId, ids]);
            const byOrder = new Map(rows.map((row) => [row.sales_order_id, row.planner_shipment_id]));
            for (const job of jobs) {
                job.planned_shipment_id = job.sales_order_id ? byOrder.get(job.sales_order_id) ?? null : null;
            }
        }
        const today = (0, planner_week_util_1.todayInTimeZone)(new Date());
        return this.planner.listShipments(this.dataSource.manager, tenantId, (0, planner_week_util_2.addIsoDays)(today, -14), (0, planner_week_util_2.addIsoDays)(today, 30));
    }
    resolveDeskDay(row) {
        const planned = String(row.planned_date || '').slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(planned))
            return planned;
        if (Number(row.has_placement))
            return null;
        const tentative = String(row.tentative_date || '').slice(0, 10);
        return /^\d{4}-\d{2}-\d{2}$/.test(tentative) ? tentative : null;
    }
    isWaitingPallet(status) {
        return (status === sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED_PEPS || status === sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING);
    }
    deskBucket(status, hasPosition, jobStatus) {
        if (status === sales_order_desk_status_1.SALES_ORDER_STATUS_ON_TRUCK ||
            status === sales_order_desk_status_1.SALES_ORDER_STATUS_ON_TRUCK_LEGACY) {
            return 'truck';
        }
        if ((0, sales_order_desk_status_1.isReadyToShipStatus)(status) || jobStatus === 'assembled')
            return 'ready';
        if (status === sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED_PEPS)
            return hasPosition ? 'selecting' : 'peps';
        if (status === sales_order_desk_status_1.SALES_ORDER_STATUS_SELECTING)
            return hasPosition ? 'selecting' : 'peps';
        if (status === sales_order_desk_status_1.SALES_ORDER_STATUS_CREATED)
            return 'created';
        return null;
    }
    stageOf(status, hasPosition) {
        if (status === 'assembled')
            return 'assembled';
        if (status === 'assembling' || status === 'waiting_assembly')
            return 'assembling';
        if (status === 'picking' || hasPosition)
            return 'picking';
        return 'queue';
    }
    isSameLocalDay(value) {
        if (!value)
            return false;
        const date = new Date(value);
        if (Number.isNaN(date.getTime()))
            return false;
        const now = new Date();
        return (date.getFullYear() === now.getFullYear() &&
            date.getMonth() === now.getMonth() &&
            date.getDate() === now.getDate());
    }
    filterJobsByStage(jobs, stage) {
        if (!stage) {
            return jobs;
        }
        if (stage === 'today') {
            return jobs.filter((job) => job.status === 'assembled' && this.isSameLocalDay(job.updated_at));
        }
        const wanted = stage === 'released' ? 'queue' : stage === 'waiting_assembly' ? 'assembling' : stage;
        return jobs.filter((job) => {
            const onDesk = !(0, sales_order_desk_status_1.isLockedDeskStatus)(job.sales_order?.general_status);
            const current = this.stageOf(job.status, !!job.position?.id);
            if (wanted === 'assembled')
                return current === 'assembled';
            return onDesk && current === wanted;
        });
    }
    mapJob(job, warehouseScope) {
        const so = job.sales_order;
        const tasks = (job.tasks ?? []).map((task) => this.mapTask(task));
        const terminal = tasks.filter((task) => control_desk_constants_1.CONTROL_DESK_TERMINAL_TASK_STATUSES.includes(task.status)).length;
        const missing = tasks.flatMap((task) => task.lines
            .filter((line) => line.status === 'short' || line.quantity_base_missing > 0)
            .map((line) => ({
            warehouse_id: task.warehouse?.id ?? null,
            warehouse_name: task.warehouse?.name ?? null,
            product_name: line.product_name,
            product_sku: line.product_sku,
            quantity_base_missing: line.quantity_base_missing,
        })));
        const customer = so?.customer ?? null;
        const customerName = customer?.name?.trim() ||
            (0, pos_sale_collection_mapper_1.formatCustomerDisplayName)(customer) ||
            null;
        return {
            id: job.id,
            sales_order_id: so?.id ?? job.sales_order_id,
            folio: so?.folio ?? null,
            customer_name: customerName,
            customer_display_name: customerName,
            expected_delivery_date: so?.expected_delivery_date ?? null,
            status: job.status,
            has_shortage: Boolean(job.has_shortage),
            assembly_started_at: job.assembly_started_at ?? null,
            stored_at: job.stored_at ?? null,
            planned_shipment_id: null,
            created_at: job.created_at,
            updated_at: job.updated_at,
            sales_order: so
                ? {
                    id: so.id,
                    folio: so.folio,
                    general_status: so.general_status,
                    expected_delivery_date: so.expected_delivery_date,
                    notes: so.notes,
                    total: so.total,
                    created_at: so.created_at,
                    customer_display_name: customerName,
                    customer: customer
                        ? {
                            id: customer.id,
                            name: customer.name ?? null,
                            lastname: customer.lastname ?? null,
                            display_name: customerName,
                            phone: customer.phone ?? null,
                            company_name: customer.company_name ?? null,
                        }
                        : null,
                }
                : null,
            billing_branch: job.billing_branch
                ? {
                    id: job.billing_branch.id,
                    code: job.billing_branch.code,
                    display_name: [job.billing_branch.code, job.billing_branch.city]
                        .filter(Boolean)
                        .join(' — '),
                }
                : null,
            position: job.position
                ? {
                    id: job.position.id,
                    code: job.position.code,
                    name: job.position.name,
                    row: job.position.row,
                    col: job.position.col,
                    kind: job.position.kind ?? 'assembly',
                }
                : null,
            progress: {
                warehouses_done: terminal,
                warehouses_total: tasks.length,
            },
            tasks,
            pick_tasks: warehouseScope?.length
                ? tasks.filter((task) => warehouseScope.includes(task.warehouse?.id ?? ''))
                : tasks,
            missing,
        };
    }
    mapTask(task) {
        const lines = (task.lines ?? []).map((line) => {
            const requested = this.toQty(line.quantity_base_requested);
            const picked = this.toQty(line.quantity_base_picked);
            const detail = line.sales_order_detail;
            const product = detail?.product;
            const uom = detail?.product_uom?.uom;
            const quantity = this.toSalesUomQty(requested, detail);
            const quantityPicked = this.toSalesUomQty(picked, detail);
            return {
                id: line.id,
                sales_order_detail_id: line.sales_order_detail_id,
                product_id: detail?.product_id ?? null,
                product_name: product?.name ?? null,
                product_sku: product?.sku ?? null,
                quantity,
                quantity_picked: quantityPicked,
                uom_name: uom?.name ?? null,
                weighed: isWeightUomName(uom?.name),
                open_quantity: requested <= 0.0005,
                uom_factor: detail?.product_uom && !detail.product_uom.is_base ? Number(detail.product_uom.factor) || 1 : 1,
                verify_issue: line.verify_issue ?? null,
                verify_qty: line.verify_qty != null ? Number(line.verify_qty) : null,
                quantity_base_requested: requested,
                quantity_base_picked: picked,
                quantity_base_missing: Math.max(parseFloat((requested - picked).toFixed(3)), 0),
                status: line.status,
            };
        });
        return {
            id: task.id,
            status: task.status,
            warehouse: task.warehouse
                ? {
                    id: task.warehouse.id,
                    name: task.warehouse.name,
                    code: task.warehouse.code,
                    storage_kind: task.warehouse.storage_kind ?? null,
                }
                : null,
            started_at: task.started_at,
            completed_at: task.completed_at,
            return_note: task.return_note ?? null,
            returned_at: task.returned_at ?? null,
            return_count: task.return_count ?? 0,
            started_by_user: (0, pos_sale_collection_mapper_1.mapPosUser)(task.starter),
            completed_by_user: (0, pos_sale_collection_mapper_1.mapPosUser)(task.completer),
            lines_count: lines.length,
            quantity_requested_total: parseFloat(lines.reduce((sum, row) => sum + row.quantity, 0).toFixed(3)),
            lines,
        };
    }
    toQty(value) {
        return parseFloat((value ?? 0).toString()) || 0;
    }
    toSalesUomQty(quantityBase, detail) {
        const detailQty = this.toQty(detail?.quantity);
        const detailBase = this.toQty(detail?.quantity_base_uom);
        if (detailBase > 0 && detailQty > 0) {
            return parseFloat(((quantityBase * detailQty) / detailBase).toFixed(3));
        }
        return quantityBase;
    }
    async loadJobOrFail(id, tenantId, manager) {
        const repo = manager ? manager.getRepository(control_desk_job_entity_1.ControlDeskJob) : this.jobRepo;
        const relations = [
            'sales_order',
            'sales_order.customer',
            'billing_branch',
            'position',
            'tasks',
            'tasks.warehouse',
            'tasks.starter',
            'tasks.completer',
            'tasks.lines',
            'tasks.lines.sales_order_detail',
            'tasks.lines.sales_order_detail.product',
            'tasks.lines.sales_order_detail.product_uom',
            'tasks.lines.sales_order_detail.product_uom.uom',
        ];
        let job = await repo.findOne({
            where: { id, tenant_id: tenantId },
            relations,
        });
        if (!job) {
            job = await repo.findOne({
                where: { sales_order_id: id, tenant_id: tenantId },
                relations,
            });
        }
        if (!job) {
            throw new common_1.NotFoundException('Pedido de Mesa de Control no encontrado');
        }
        return job;
    }
    requireTask(job, taskId) {
        const task = (job.tasks ?? []).find((row) => row.id === taskId);
        if (!task) {
            throw new common_1.NotFoundException('Tarea de almacén no encontrada');
        }
        return task;
    }
    assertTasksTerminal(job) {
        const active = (job.tasks ?? []).filter((task) => task.status !== 'cancelled');
        const pending = active.filter((task) => !control_desk_constants_1.CONTROL_DESK_TERMINAL_TASK_STATUSES.includes(task.status));
        if (pending.length) {
            const names = pending
                .map((task) => task.warehouse?.name ?? task.warehouse_id)
                .join(', ');
            throw new common_1.BadRequestException(`Faltan almacenes por surtir: ${names}`);
        }
    }
    async assertCanActOnWarehouse(tenantId, actor, warehouseId) {
        if (actor.hasAdminRole) {
            return;
        }
        const assigned = await this.getAssignedWarehouses(tenantId, actor.userId);
        if (!assigned.length) {
            return;
        }
        if (!assigned.some((w) => w.id === warehouseId)) {
            throw new common_1.ForbiddenException('Solo puedes surtir el almacén que tienes asignado');
        }
    }
    assertAdminOrUnscoped(actor, assigned) {
        if (actor.hasAdminRole || !assigned.length) {
            return;
        }
        throw new common_1.ForbiddenException('Solo un supervisor de Mesa de Control puede armar o corroborar');
    }
    async requirePosition(manager, tenantId, positionId, billingBranchId, kind) {
        const position = await manager.findOne(control_desk_position_entity_1.ControlDeskPosition, {
            where: { id: positionId, tenant_id: tenantId },
        });
        if (!position || !position.is_active) {
            throw new common_1.NotFoundException('Posición no encontrada');
        }
        if (position.billing_branch_id !== billingBranchId) {
            throw new common_1.BadRequestException('La posición no pertenece a la sucursal de la orden');
        }
        if (kind && (position.kind ?? 'assembly') !== kind) {
            throw new common_1.BadRequestException(kind === 'storage'
                ? `La posición ${position.code} es de armado, no de resguardo`
                : `La posición ${position.code} es de resguardo, no de armado`);
        }
        return position;
    }
    async nextFreePosition(manager, tenantId, billingBranchId, jobId, kind = 'assembly') {
        const positions = await manager.find(control_desk_position_entity_1.ControlDeskPosition, {
            where: { tenant_id: tenantId, billing_branch_id: billingBranchId, is_active: true, kind },
            order: { sort_order: 'ASC', row: 'ASC', col: 'ASC', code: 'ASC' },
        });
        for (const position of positions) {
            const occupant = await manager.findOne(control_desk_job_entity_1.ControlDeskJob, {
                where: { position_id: position.id },
            });
            if (!occupant || occupant.id === jobId || occupant.status === 'cancelled') {
                return position;
            }
        }
        return null;
    }
    async assertBranch(tenantId, billingBranchId) {
        const branch = await this.branchRepo
            .createQueryBuilder('branch')
            .innerJoin('branch.fiscal_configuration', 'fc')
            .where('branch.id = :billingBranchId', { billingBranchId })
            .andWhere('fc.tenant_id = :tenantId', { tenantId })
            .getOne();
        if (!branch) {
            throw new common_1.NotFoundException('La sucursal no existe o no pertenece a la organización');
        }
        return branch;
    }
};
exports.WarehouseControlService = WarehouseControlService;
exports.WarehouseControlService = WarehouseControlService = WarehouseControlService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sales_order_entity_1.SalesOrder)),
    __param(1, (0, typeorm_1.InjectRepository)(control_desk_job_entity_1.ControlDeskJob)),
    __param(2, (0, typeorm_1.InjectRepository)(control_desk_pick_task_entity_1.ControlDeskPickTask)),
    __param(3, (0, typeorm_1.InjectRepository)(control_desk_position_entity_1.ControlDeskPosition)),
    __param(4, (0, typeorm_1.InjectRepository)(user_warehouse_assignment_entity_1.UserWarehouseAssignment)),
    __param(5, (0, typeorm_1.InjectRepository)(billing_branch_entity_1.BillingBranch)),
    __param(6, (0, typeorm_1.InjectRepository)(warehouse_entity_1.Warehouse)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        sales_order_fulfillment_service_1.SalesOrderFulfillmentService,
        control_desk_lifecycle_service_1.ControlDeskLifecycleService,
        typeorm_2.DataSource,
        control_desk_settings_service_1.ControlDeskSettingsService,
        realtime_gateway_1.RealtimeGateway,
        shippings_service_1.ShippingsService,
        planner_service_1.PlannerService,
        core_1.ModuleRef])
], WarehouseControlService);
//# sourceMappingURL=warehouse-control.service.js.map