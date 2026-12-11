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
var ReceiptService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReceiptService = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const control_desk_settings_service_1 = require("../../realtime/control-desk-settings.service");
const sales_order_service_1 = require("../../sales-orders/services/sales-order.service");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const purchase_order_batch_entity_1 = require("../../../entities/purchase-orders/purchase-order-batch.entity");
const purchase_order_batch_detail_entity_1 = require("../../../entities/purchase-orders/purchase-order-batch-detail.entity");
const inventory_batch_entity_1 = require("../../../entities/purchase-orders/inventory-batch.entity");
const uom_catalog_entity_1 = require("../../../entities/uom-catalog/uom-catalog.entity");
const purchase_order_reception_entity_1 = require("../../../entities/purchase-orders/purchase-order-reception.entity");
const waste_enums_1 = require("../../../entities/waste/waste.enums");
const waste_service_1 = require("../../waste/waste.service");
const uuid_1 = require("uuid");
const receive_purchase_order_dto_1 = require("../dto/receive-purchase-order.dto");
const receipt_validator_service_1 = require("./receipt-validator.service");
const batch_creator_service_1 = require("./batch-creator.service");
const total_calculator_service_1 = require("./total-calculator.service");
const tenant_validator_service_1 = require("./tenant-validator.service");
const purchase_order_activity_service_1 = require("./purchase-order-activity.service");
const purchase_order_real_cost_service_1 = require("./purchase-order-real-cost.service");
const purchase_order_line_breakdown_util_1 = require("../utils/purchase-order-line-breakdown.util");
const purchase_order_activity_change_util_1 = require("../utils/purchase-order-activity-change.util");
const purchase_order_movements_1 = require("../constants/purchase-order-movements");
const fiscal_tax_policy_util_1 = require("../../billing/utils/fiscal-tax-policy.util");
let ReceiptService = ReceiptService_1 = class ReceiptService {
    purchaseOrderRepository;
    lineItemRepository;
    inventoryBatchRepository;
    uomCatalogRepository;
    receiptValidatorService;
    batchCreatorService;
    totalCalculatorService;
    tenantValidatorService;
    activityService;
    realCostService;
    wasteService;
    dataSource;
    moduleRef;
    logger = new common_1.Logger(ReceiptService_1.name);
    constructor(purchaseOrderRepository, lineItemRepository, inventoryBatchRepository, uomCatalogRepository, receiptValidatorService, batchCreatorService, totalCalculatorService, tenantValidatorService, activityService, realCostService, wasteService, dataSource, moduleRef) {
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.lineItemRepository = lineItemRepository;
        this.inventoryBatchRepository = inventoryBatchRepository;
        this.uomCatalogRepository = uomCatalogRepository;
        this.receiptValidatorService = receiptValidatorService;
        this.batchCreatorService = batchCreatorService;
        this.totalCalculatorService = totalCalculatorService;
        this.tenantValidatorService = tenantValidatorService;
        this.activityService = activityService;
        this.realCostService = realCostService;
        this.wasteService = wasteService;
        this.dataSource = dataSource;
        this.moduleRef = moduleRef;
    }
    async holdWaitingBackorders(tenantId, userId, productIds) {
        try {
            const settings = this.moduleRef.get(control_desk_settings_service_1.ControlDeskSettingsService, { strict: false });
            if (!(await settings.get(tenantId)).backorder_on_shortage)
                return;
            const salesOrders = this.moduleRef.get(sales_order_service_1.SalesOrderService, { strict: false });
            const reserved = await salesOrders.holdWaitingBackorders(tenantId, userId, productIds);
            if (reserved.length) {
                this.logger.log(`Órdenes por faltante apartadas al recibir: ${reserved.join(', ')}`);
            }
        }
        catch (error) {
            this.logger.warn(`No se pudieron apartar órdenes por faltante: ${error.message}`);
        }
    }
    async receive(id, dto, tenantId, userId) {
        try {
            await this.tenantValidatorService.validatePOBelongsToTenant(id, tenantId);
            const purchaseOrder = await this.purchaseOrderRepository.findOne({
                where: { id, tenant_id: tenantId },
                relations: ['line_items'],
            });
            if (!purchaseOrder) {
                throw new common_1.NotFoundException(`Orden de compra no encontrada: ${id}`);
            }
            const linkedBatches = await this.inventoryBatchRepository.find({
                where: {
                    purchase_order_batch_id: id,
                    tenant_id: tenantId,
                },
            });
            const stillOnHand = linkedBatches.filter((batch) => Number(batch.available_quantity) > 0.001);
            const liveDirect = stillOnHand.filter((batch) => !batch.transferred_from_batch_id);
            const additionalReceipt = (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(purchaseOrder.additional_receipt_open, false);
            if (!additionalReceipt && liveDirect.length > 0 && purchaseOrder.general_status === 'Creada') {
                this.logger.warn(`PO ${id} tiene lotes pero sigue en Creada; se completa el estado a Recibida`);
                await this.finalizeReceivedStatus(id, tenantId, userId, dto, purchaseOrder);
                await this.realCostService.recalculateIfEnabled(tenantId, id);
                await this.recordReceivedStatus(id, tenantId, userId, dto.received_items.length);
                return this.loadReceivedPurchaseOrder(id);
            }
            if (purchaseOrder.general_status !== 'Creada') {
                throw new common_1.BadRequestException(`No se puede recibir la orden de compra. Estado actual: ${purchaseOrder.general_status}`);
            }
            if (!additionalReceipt && stillOnHand.length > 0) {
                throw new common_1.BadRequestException('La orden de compra ya tiene lotes con existencia. Si una recepción falló antes, contacta a soporte antes de reintentar.');
            }
            const taxPolicy = await (0, fiscal_tax_policy_util_1.loadFiscalTaxPolicy)(this.dataSource, purchaseOrder.fiscal_configuration_id, tenantId);
            for (const item of dto.received_items || []) {
                const taxes = (0, fiscal_tax_policy_util_1.clampTaxPercentages)(Number(item.iva_percentage || 0), Number(item.ieps_percentage || 0), taxPolicy);
                item.iva_percentage = taxes.ivaPercentage;
                item.ieps_percentage = taxes.iepsPercentage;
                if (!taxPolicy.ivaEnabled) {
                    item.iva_unit = 0;
                }
                if (!taxPolicy.iepsEnabled) {
                    item.ieps_unit = 0;
                }
            }
            const linesWithStock = new Set(linkedBatches
                .filter((batch) => Number(batch.available_quantity) > 0.001 || Number(batch.initial_quantity) > 0)
                .map((batch) => batch.purchase_order_detail_id)
                .filter((lineId) => !!lineId));
            await this.receiptValidatorService.validateReceivedItems(dto.received_items);
            await this.assertMeasureUomsExist(dto.received_items, tenantId);
            const productIds = [...new Set(dto.received_items.map((item) => item.product_id))];
            const productUomsMap = new Map();
            for (const productId of productIds) {
                const productUoms = await this.lineItemRepository.query(`SELECT * FROM product_uoms WHERE product_id = ?`, [productId]);
                productUomsMap.set(productId, productUoms);
            }
            for (const item of dto.received_items) {
                if (item.received_weight == null)
                    continue;
                const lineQty = (item.lot_mode === receive_purchase_order_dto_1.ReceiptLotMode.MULTIPLE || (item.lots?.length ?? 0) > 0) && item.lots?.length
                    ? item.lots.reduce((acc, lot) => acc + Number(lot.quantity || 0), 0)
                    : Number(item.quantity || 0);
                if (!(lineQty > 0))
                    continue;
                const [kgUom] = await this.dataSource.query(`SELECT pu.is_base, pu.factor FROM product_uoms pu
             JOIN uom_catalog u ON u.id = pu.uom_catalog_id
            WHERE pu.product_id = ?
              AND LOWER(TRIM(u.name)) IN ('kg', 'kgs', 'kilo', 'kilos', 'kilogramo', 'kilogramos')
            LIMIT 1`, [item.product_id]);
                if (!kgUom) {
                    throw new common_1.BadRequestException('Para pesar en la recepción el producto necesita la unidad Kilo. Agrégala en el producto.');
                }
                const weightBase = kgUom.is_base
                    ? Number(item.received_weight)
                    : Number(item.received_weight) * (Number(kgUom.factor) || 1);
                item.weight_factor = weightBase / lineQty;
            }
            await this.assertReceiptWarehouses(purchaseOrder, dto, tenantId);
            const receptionId = (0, uuid_1.v4)();
            const receptionPlan = await this.buildReceptionPlan(purchaseOrder, dto, additionalReceipt);
            const batchNumbersByLine = new Map();
            const pushBatchNumber = (lineId, batchNumber) => {
                batchNumbersByLine.set(lineId, [...(batchNumbersByLine.get(lineId) ?? []), batchNumber]);
            };
            const queryRunner = this.dataSource.createQueryRunner();
            await queryRunner.connect();
            await queryRunner.startTransaction();
            try {
                for (const receivedItem of dto.received_items) {
                    const hasLots = Array.isArray(receivedItem.lots) && receivedItem.lots.length > 0;
                    const lots = receivedItem.lots || [];
                    const lotMode = receivedItem.lot_mode ||
                        (hasLots ? receive_purchase_order_dto_1.ReceiptLotMode.MULTIPLE : receive_purchase_order_dto_1.ReceiptLotMode.SINGLE);
                    const totalQuantityInLineUom = lotMode === receive_purchase_order_dto_1.ReceiptLotMode.MULTIPLE
                        ? lots.reduce((acc, lot) => acc + Number(lot.quantity || 0), 0)
                        : Number(receivedItem.quantity || 0);
                    if (totalQuantityInLineUom > 0) {
                        const productUoms = productUomsMap.get(receivedItem.product_id) || [];
                        const productUom = productUoms.find((p) => p.id === receivedItem.product_uom_id);
                        if (!productUom) {
                            throw new common_1.BadRequestException(`Unidad de medida no soportada para este producto`);
                        }
                        const baseUom = productUoms.find((p) => p.is_base);
                        if (!baseUom) {
                            throw new common_1.BadRequestException(`Unidad de medida base no encontrada para el producto: ${receivedItem.product_id}`);
                        }
                        const factor = productUom.factor || 1;
                        const addedConverted = receivedItem.weight_factor
                            ? parseFloat((totalQuantityInLineUom * receivedItem.weight_factor).toFixed(3))
                            : productUom.is_base
                                ? totalQuantityInLineUom
                                : totalQuantityInLineUom * factor;
                        const existingLine = (purchaseOrder.line_items || []).find((line) => line.id === receivedItem.line_item_id);
                        const alreadyQty = additionalReceipt && linesWithStock.has(receivedItem.line_item_id)
                            ? Number(existingLine?.received_original_quantity || 0)
                            : 0;
                        const nextQty = alreadyQty + totalQuantityInLineUom;
                        const unitTotal = alreadyQty > 0
                            ? Number(existingLine?.received_original_unit_total || receivedItem.unit_total)
                            : Number(receivedItem.unit_total);
                        const convertedQuantity = alreadyQty > 0
                            ? Number(existingLine?.received_converted_quantity || 0) + addedConverted
                            : addedConverted;
                        await queryRunner.manager.update(purchase_order_batch_detail_entity_1.PurchaseOrderBatchDetail, { id: receivedItem.line_item_id }, {
                            received_original_product_id: receivedItem.product_id,
                            received_original_uom_id: productUom.uom_catalog_id,
                            product_uom_id: productUom.id,
                            received_original_quantity: nextQty,
                            received_original_unit_total: (0, purchase_order_line_breakdown_util_1.roundPoUnitCost)(unitTotal),
                            received_original_iva_percentage: receivedItem.iva_percentage,
                            received_original_iva_unit: receivedItem.iva_unit,
                            received_original_ieps_percentage: receivedItem.ieps_percentage,
                            received_original_ieps_unit: receivedItem.ieps_unit,
                            ...(0, purchase_order_line_breakdown_util_1.computeReceivedLineBreakdown)(nextQty, unitTotal, Number(receivedItem.iva_percentage || 0), Number(receivedItem.ieps_percentage || 0)),
                            received_converted_quantity: convertedQuantity,
                            received_converted_uom_id: baseUom.uom_catalog_id,
                            updated_by: userId,
                        });
                    }
                }
                for (const receivedItem of dto.received_items) {
                    const hasLots = Array.isArray(receivedItem.lots) && receivedItem.lots.length > 0;
                    const lots = receivedItem.lots || [];
                    const lotMode = receivedItem.lot_mode ||
                        (hasLots ? receive_purchase_order_dto_1.ReceiptLotMode.MULTIPLE : receive_purchase_order_dto_1.ReceiptLotMode.SINGLE);
                    const productUoms = productUomsMap.get(receivedItem.product_id) || [];
                    if (lotMode === receive_purchase_order_dto_1.ReceiptLotMode.MULTIPLE && hasLots) {
                        for (const lot of lots) {
                            const lotReceivedItem = {
                                ...receivedItem,
                                quantity: Number(lot.quantity || 0),
                                product_uom_id: lot.product_uom_id,
                                measure: lot.measure ?? receivedItem.measure,
                                measure_uom_id: lot.measure_uom_id ?? receivedItem.measure_uom_id,
                            };
                            const batch = await this.batchCreatorService.createBatchForReceivedItem(lotReceivedItem, purchaseOrder, receivedItem.line_item_id, userId, productUoms, lot.tag_identifier, queryRunner.manager);
                            pushBatchNumber(receivedItem.line_item_id, batch.batch_number);
                            await this.registerReceptionWaste(queryRunner.manager, batch, Number(lot.rejected_quantity || 0), lot.product_uom_id, productUoms, receivedItem, receptionId, tenantId, userId);
                        }
                    }
                    else if (Number(receivedItem.quantity || 0) > 0) {
                        const batch = await this.batchCreatorService.createBatchForReceivedItem(receivedItem, purchaseOrder, receivedItem.line_item_id, userId, productUoms, undefined, queryRunner.manager);
                        pushBatchNumber(receivedItem.line_item_id, batch.batch_number);
                        await this.registerReceptionWaste(queryRunner.manager, batch, Number(receivedItem.rejected_quantity || 0), receivedItem.product_uom_id, productUoms, receivedItem, receptionId, tenantId, userId);
                    }
                }
                await this.saveReception(queryRunner.manager, receptionId, purchaseOrder, tenantId, userId, dto, receptionPlan, batchNumbersByLine);
                if (additionalReceipt) {
                    await this.persistReceivedTotalsFromLines(queryRunner.manager, id, tenantId, userId);
                }
                else {
                    await this.applyReceivedTotals(queryRunner.manager.getRepository(purchase_order_batch_entity_1.PurchaseOrderBatch), id, tenantId, userId, dto);
                }
                await queryRunner.commitTransaction();
            }
            catch (txError) {
                await queryRunner.rollbackTransaction();
                throw txError;
            }
            finally {
                await queryRunner.release();
            }
            this.logger.log(`Recepción procesada para OC ${id} por usuario ${userId}`);
            await this.realCostService.recalculateIfEnabled(tenantId, id);
            await this.recordReceivedStatus(id, tenantId, userId, dto.received_items.length, additionalReceipt);
            await this.recordReceptionActivity(id, tenantId, userId, dto, receptionPlan);
            await this.holdWaitingBackorders(tenantId, userId, [...new Set(dto.received_items.map((item) => item.product_id))]);
            return this.loadReceivedPurchaseOrder(id);
        }
        catch (error) {
            const errorContext = {
                poId: id,
                tenantId,
                userId,
                errorType: error.constructor.name,
                errorMessage: error.message,
                timestamp: new Date().toISOString(),
            };
            this.logger.error(`Error al procesar recepción. Context: ${JSON.stringify(errorContext)}`, error.stack);
            if (error instanceof common_1.NotFoundException || error instanceof common_1.BadRequestException) {
                throw error;
            }
            throw new common_1.BadRequestException(`Error al procesar la recepción: ${error.message}`);
        }
    }
    async finalizeReceivedStatus(id, tenantId, userId, dto, purchaseOrder) {
        if (dto?.received_items?.length) {
            await this.receiptValidatorService.validateReceivedItems(dto.received_items);
            await this.assertMeasureUomsExist(dto.received_items, tenantId);
            await this.applyReceivedTotals(this.purchaseOrderRepository, id, tenantId, userId, dto);
            return;
        }
        const lines = purchaseOrder.line_items || [];
        let subtotal = 0;
        let iva = 0;
        let ieps = 0;
        for (const line of lines) {
            const qty = Number(line.received_original_quantity || 0);
            if (qty <= 0)
                continue;
            subtotal += qty * Number(line.received_original_unit_total || 0);
            iva += qty * Number(line.received_original_iva_unit || 0);
            ieps += qty * Number(line.received_original_ieps_unit || 0);
        }
        await this.purchaseOrderRepository.update({ id, tenant_id: tenantId }, {
            general_status: 'Recibida',
            received_subtotal: this.roundMoney(subtotal),
            received_iva_total: this.roundMoney(iva),
            received_ieps_total: this.roundMoney(ieps),
            received_total: this.roundMoney(subtotal + iva + ieps),
            updated_by: userId,
        });
    }
    async applyReceivedTotals(repo, id, tenantId, userId, dto) {
        const receivedSubtotal = this.totalCalculatorService.calculateReceivedSubtotal(dto.received_items);
        const receivedIvaTotal = this.totalCalculatorService.calculateReceivedIvaTotal(dto.received_items);
        const receivedIepsTotal = this.totalCalculatorService.calculateReceivedIepsTotal(dto.received_items);
        const receivedTotal = this.totalCalculatorService.calculateReceivedTotal(dto.received_items);
        await repo.update({ id, tenant_id: tenantId }, {
            received_subtotal: receivedSubtotal,
            received_iva_total: receivedIvaTotal,
            received_ieps_total: receivedIepsTotal,
            received_total: receivedTotal,
            general_status: 'Recibida',
            additional_receipt_open: false,
            updated_by: userId,
        });
    }
    async persistReceivedTotalsFromLines(manager, id, tenantId, userId) {
        const lines = await manager.find(purchase_order_batch_detail_entity_1.PurchaseOrderBatchDetail, {
            where: { purchase_order_batch_id: id },
        });
        let subtotal = 0;
        let iva = 0;
        let ieps = 0;
        let total = 0;
        for (const line of lines) {
            const qty = Number(line.received_original_quantity || 0);
            if (qty <= 0)
                continue;
            subtotal += Number(line.received_line_subtotal || 0);
            iva += Number(line.received_line_iva || 0);
            ieps += Number(line.received_line_ieps || 0);
            total += Number(line.received_line_total || 0);
        }
        await manager.update(purchase_order_batch_entity_1.PurchaseOrderBatch, { id, tenant_id: tenantId }, {
            received_subtotal: this.roundMoney(subtotal),
            received_iva_total: this.roundMoney(iva),
            received_ieps_total: this.roundMoney(ieps),
            received_total: this.roundMoney(total),
            general_status: 'Recibida',
            additional_receipt_open: false,
            updated_by: userId,
        });
    }
    async recordReceivedStatus(purchaseOrderId, tenantId, userId, receivedItems, additionalReceipt = false) {
        try {
            await this.activityService.record({
                tenantId,
                purchaseOrderId,
                type: purchase_order_movements_1.PURCHASE_ORDER_MOVEMENT_TYPES.STATUS_CHANGED,
                actorId: userId,
                description: additionalReceipt
                    ? 'Ingreso adicional de mercancía. La orden volvió a Recibida.'
                    : 'La orden pasó de Creada a Recibida.',
                changes: (0, purchase_order_activity_change_util_1.compactActivityChanges)([
                    (0, purchase_order_activity_change_util_1.activityChange)('general_status', 'Estatus', 'Creada', 'Recibida'),
                ]),
                metadata: { received_items: receivedItems },
            });
        }
        catch (error) {
            this.logger.error('No se pudo guardar el movimiento de recepción', error);
        }
    }
    async loadReceivedPurchaseOrder(id) {
        const updatedPO = await this.purchaseOrderRepository.findOne({
            where: { id },
            relations: [
                'line_items',
                'line_items.product_uom',
                'line_items.product_uom.uom',
                'line_items.received_uom',
            ],
        });
        if (!updatedPO) {
            throw new common_1.NotFoundException(`Orden de compra no encontrada después de la recepción: ${id}`);
        }
        return updatedPO;
    }
    async assertMeasureUomsExist(items, tenantId) {
        const ids = new Set();
        for (const item of items) {
            if (item.measure_uom_id) {
                ids.add(item.measure_uom_id);
            }
            for (const lot of item.lots || []) {
                if (lot.measure_uom_id) {
                    ids.add(lot.measure_uom_id);
                }
            }
        }
        if (ids.size === 0) {
            return;
        }
        const found = await this.uomCatalogRepository
            .createQueryBuilder('uom')
            .select('uom.id')
            .where('uom.tenant_id = :tenantId', { tenantId })
            .andWhere('uom.id IN (:...ids)', { ids: [...ids] })
            .getMany();
        if (found.length !== ids.size) {
            throw new common_1.BadRequestException('Unidad de tamaño no encontrada en el catálogo. Elige Foot, PIES u otra unidad; no uses la de la orden de compra');
        }
    }
    async listReceptions(id, tenantId) {
        await this.tenantValidatorService.validatePOBelongsToTenant(id, tenantId);
        const receptions = await this.dataSource.getRepository(purchase_order_reception_entity_1.PurchaseOrderReception).find({
            where: { purchase_order_id: id, tenant_id: tenantId },
            relations: ['created_by_user'],
            order: { reception_number: 'DESC' },
        });
        const waste = await this.wasteService.listForPurchaseOrder(tenantId, id);
        return {
            receptions: receptions.map((reception) => ({
                id: reception.id,
                reception_number: reception.reception_number,
                reception_type: reception.reception_type,
                shortage_reason: reception.shortage_reason,
                notes: reception.notes,
                total_received: Number(reception.total_received || 0),
                total_rejected: Number(reception.total_rejected || 0),
                total_shortage: Number(reception.total_shortage || 0),
                lines: reception.lines ?? [],
                created_at: reception.created_at,
                created_by: reception.created_by,
                created_by_name: reception.created_by_user
                    ? `${reception.created_by_user.first_name || ''} ${reception.created_by_user.last_name || ''}`.trim() || null
                    : null,
            })),
            waste,
        };
    }
    async assertReceiptWarehouses(purchaseOrder, dto, tenantId) {
        const incoming = (dto.received_items || []).filter((item) => {
            const lots = item.lots;
            const lotQty = (lots || []).reduce((sum, lot) => sum + Number(lot?.quantity || 0), 0);
            return Number(item.quantity || 0) > 0 || lotQty > 0;
        });
        if (!purchaseOrder.warehouse_id && incoming.some((item) => !item.warehouse_id)) {
            throw new common_1.BadRequestException('Elige el almacén de cada producto que recibes');
        }
        const ids = [...new Set(incoming.map((item) => item.warehouse_id).filter(Boolean))];
        if (!ids.length)
            return;
        const rows = await this.dataSource.query(`SELECT w.id, w.billing_branch_id, b.fiscal_configuration_id
           FROM warehouses w
           LEFT JOIN billing_branches b ON b.id = w.billing_branch_id
          WHERE w.tenant_id = ? AND w.id IN (${ids.map(() => '?').join(',')})`, [tenantId, ...ids]);
        for (const id of ids) {
            const row = rows.find((r) => r.id === id);
            if (!row)
                throw new common_1.BadRequestException('Almacén no encontrado');
            if (purchaseOrder.billing_branch_id && row.billing_branch_id !== purchaseOrder.billing_branch_id) {
                throw new common_1.BadRequestException('El almacén no es de la sucursal de la orden de compra');
            }
            if (row.fiscal_configuration_id !== purchaseOrder.fiscal_configuration_id) {
                throw new common_1.BadRequestException('El almacén no es de la razón social de la orden de compra');
            }
        }
    }
    async buildReceptionPlan(purchaseOrder, dto, additionalReceipt) {
        const lines = purchaseOrder.line_items || [];
        const productIds = [...new Set(lines.map((line) => line.product_id).filter(Boolean))];
        const productUomIds = [...new Set(lines.map((line) => line.product_uom_id).filter(Boolean))];
        const productNames = new Map();
        const uomNames = new Map();
        if (productIds.length) {
            const rows = await this.dataSource.query(`SELECT id, name FROM products WHERE id IN (${productIds.map(() => '?').join(', ')})`, productIds);
            rows.forEach((row) => productNames.set(row.id, row.name));
        }
        if (productUomIds.length) {
            const rows = await this.dataSource.query(`SELECT pu.id, uc.name FROM product_uoms pu
         JOIN uom_catalog uc ON uc.id = pu.uom_catalog_id
         WHERE pu.id IN (${productUomIds.map(() => '?').join(', ')})`, productUomIds);
            rows.forEach((row) => uomNames.set(row.id, row.name));
        }
        const itemsByLine = new Map(dto.received_items.map((item) => [item.line_item_id, item]));
        const planLines = [];
        let totalReceived = 0;
        let totalRejected = 0;
        let totalShortage = 0;
        for (const line of lines) {
            const item = itemsByLine.get(line.id);
            const productName = productNames.get(line.product_id) ?? null;
            const label = productName ?? 'la línea';
            let received = 0;
            let rejected = 0;
            if (item) {
                const hasLots = Array.isArray(item.lots) && item.lots.length > 0;
                const lotMode = item.lot_mode || (hasLots ? receive_purchase_order_dto_1.ReceiptLotMode.MULTIPLE : receive_purchase_order_dto_1.ReceiptLotMode.SINGLE);
                if (lotMode === receive_purchase_order_dto_1.ReceiptLotMode.MULTIPLE) {
                    for (const lot of item.lots || []) {
                        const lotQty = Number(lot.quantity || 0);
                        const lotRejected = Number(lot.rejected_quantity || 0);
                        if (lotRejected - lotQty > 0.0005) {
                            throw new common_1.BadRequestException(`La merma del lote ${lot.tag_identifier} de ${label} no puede ser mayor a lo recibido`);
                        }
                        received += lotQty;
                        rejected += lotRejected;
                    }
                }
                else {
                    received = Number(item.quantity || 0);
                    rejected = Number(item.rejected_quantity || 0);
                    if (rejected - received > 0.0005) {
                        throw new common_1.BadRequestException(`La merma de ${label} no puede ser mayor a lo recibido`);
                    }
                }
                if (rejected > 0 && !item.rejection_reason) {
                    throw new common_1.BadRequestException(`Indica el motivo de la merma de ${label}`);
                }
            }
            const ordered = Number(line.quantity || 0);
            const previously = additionalReceipt ? Number(line.received_original_quantity || 0) : 0;
            const shortage = Math.max(0, this.roundQty(ordered - previously - received));
            totalReceived += received;
            totalRejected += rejected;
            totalShortage += shortage;
            planLines.push({
                line_item_id: line.id,
                product_id: line.product_id,
                product_name: productName,
                uom_name: uomNames.get(line.product_uom_id) ?? null,
                ordered_quantity: this.roundQty(ordered),
                previously_received_quantity: this.roundQty(previously),
                received_quantity: this.roundQty(received),
                rejected_quantity: this.roundQty(rejected),
                accepted_quantity: this.roundQty(received - rejected),
                shortage_quantity: shortage,
                rejection_reason: rejected > 0 ? item?.rejection_reason ?? null : null,
                rejection_notes: rejected > 0 ? item?.rejection_notes?.trim() || null : null,
                batch_numbers: [],
            });
        }
        if (totalShortage > 0.0005 && !(dto.shortage_reason ?? '').trim()) {
            throw new common_1.BadRequestException('La recepción queda incompleta: indica el motivo del faltante');
        }
        return {
            lines: planLines,
            totalReceived: this.roundQty(totalReceived),
            totalRejected: this.roundQty(totalRejected),
            totalShortage: this.roundQty(totalShortage),
        };
    }
    async registerReceptionWaste(manager, batch, rejectedInLineUom, productUomId, productUoms, item, receptionId, tenantId, userId) {
        if (!(rejectedInLineUom > 0)) {
            return;
        }
        const productUom = productUoms.find((uom) => uom.id === productUomId);
        const weightFactor = Number(item?.weight_factor || 0);
        const factor = weightFactor || Number(productUom?.factor || 1);
        const baseQty = weightFactor
            ? parseFloat((rejectedInLineUom * weightFactor).toFixed(3))
            : productUom?.is_base
                ? rejectedInLineUom
                : rejectedInLineUom * factor;
        const occurredAt = batch.created_at
            ? new Date(new Date(batch.created_at).getTime() + 1000)
            : undefined;
        await this.wasteService.registerFromBatch(manager, {
            tenantId,
            batchId: batch.id,
            quantity: baseQty,
            source: waste_enums_1.WasteSource.PURCHASE_RECEIPT,
            reason: item.rejection_reason ?? waste_enums_1.WasteReason.QUALITY,
            notes: item.rejection_notes?.trim() || null,
            userId,
            purchaseOrderReceptionId: receptionId,
            occurredAt,
        });
    }
    async saveReception(manager, receptionId, purchaseOrder, tenantId, userId, dto, plan, batchNumbersByLine) {
        const repo = manager.getRepository(purchase_order_reception_entity_1.PurchaseOrderReception);
        const previous = await repo.count({
            where: { purchase_order_id: purchaseOrder.id, tenant_id: tenantId },
        });
        const partial = plan.totalShortage > 0.0005;
        await repo.insert({
            id: receptionId,
            tenant_id: tenantId,
            purchase_order_id: purchaseOrder.id,
            reception_number: previous + 1,
            reception_type: partial ? 'partial' : 'complete',
            shortage_reason: partial ? dto.shortage_reason?.trim() || null : null,
            notes: dto.notes?.trim() || null,
            total_received: plan.totalReceived,
            total_rejected: plan.totalRejected,
            total_shortage: plan.totalShortage,
            lines: plan.lines.map((line) => ({
                ...line,
                batch_numbers: batchNumbersByLine.get(line.line_item_id) ?? [],
            })),
            created_by: userId,
        });
    }
    async recordReceptionActivity(purchaseOrderId, tenantId, userId, dto, plan) {
        const partial = plan.totalShortage > 0.0005;
        const withWaste = plan.totalRejected > 0.0005;
        if (!partial && !withWaste) {
            return;
        }
        const parts = [];
        if (partial) {
            parts.push(`Recepción parcial: faltaron ${plan.totalShortage}. Motivo: ${dto.shortage_reason?.trim()}.`);
        }
        if (withWaste) {
            parts.push(`Merma al recibir: ${plan.totalRejected} (no entra a inventario vendible).`);
        }
        try {
            await this.activityService.record({
                tenantId,
                purchaseOrderId,
                type: purchase_order_movements_1.PURCHASE_ORDER_MOVEMENT_TYPES.RECEIVED,
                actorId: userId,
                title: partial ? 'Recepción parcial' : 'Recepción con merma',
                description: parts.join(' '),
                metadata: {
                    total_received: plan.totalReceived,
                    total_rejected: plan.totalRejected,
                    total_shortage: plan.totalShortage,
                },
            });
        }
        catch (error) {
            this.logger.error('No se pudo guardar el movimiento de recepción parcial', error);
        }
    }
    roundQty(value) {
        return Math.round((Number(value) || 0) * 1000) / 1000;
    }
    roundMoney(value) {
        return Math.round(value * 100) / 100;
    }
};
exports.ReceiptService = ReceiptService;
exports.ReceiptService = ReceiptService = ReceiptService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(purchase_order_batch_entity_1.PurchaseOrderBatch)),
    __param(1, (0, typeorm_1.InjectRepository)(purchase_order_batch_detail_entity_1.PurchaseOrderBatchDetail)),
    __param(2, (0, typeorm_1.InjectRepository)(inventory_batch_entity_1.InventoryBatch)),
    __param(3, (0, typeorm_1.InjectRepository)(uom_catalog_entity_1.UoMCatalog)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        receipt_validator_service_1.ReceiptValidatorService,
        batch_creator_service_1.BatchCreatorService,
        total_calculator_service_1.TotalCalculatorService,
        tenant_validator_service_1.TenantValidatorService,
        purchase_order_activity_service_1.PurchaseOrderActivityService,
        purchase_order_real_cost_service_1.PurchaseOrderRealCostService,
        waste_service_1.WasteService,
        typeorm_2.DataSource,
        core_1.ModuleRef])
], ReceiptService);
//# sourceMappingURL=receipt.service.js.map