import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { InventoryAdjustmentController } from '../inventory-adjustment.controller';
import { Product } from '../../../entities/products/product.entity';
import { ProductUoM } from '../../../entities/products/product-uom.entity';
import { Warehouse } from '../../../entities/warehouse/warehouse.entity';
import { InventoryStockLedgerService } from './inventory-stock-ledger.service';
import { InventoryStockLedgerValuationService } from './inventory-stock-ledger-valuation.service';
import { BatchNumberGeneratorService } from '../../purchase-orders/services/batch-number-generator.service';
import { S3Service } from '../../../common/services/s3.service';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { BadRequestException } from '@nestjs/common';
import { InventoryAdjustmentService } from './inventory-adjustment.service';
import {
  InventoryAdjustmentLineType,
  InventoryAdjustmentReason,
  InventoryAdjustmentStatus,
} from '../../../entities/inventory/inventory-adjustment.enums';
import { InventoryAdjustment } from '../../../entities/inventory/inventory-adjustment.entity';
import { InventoryAdjustmentLine } from '../../../entities/inventory/inventory-adjustment-line.entity';
import { InventoryBatch } from '../../../entities/purchase-orders/inventory-batch.entity';
import { InventoryStockLedgerMovementType } from '../../../entities/inventory/inventory-stock-ledger-movement-type.enum';
import { computeReclassifiedUnitCost } from '../utils/inventory-adjustment.util';

const tenantId = 'tenant-1';
const userId = 'user-1';
const warehouseId = 'wh-1';

const qbChain = (overrides: Record<string, unknown> = {}) => ({
  leftJoinAndSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  addOrderBy: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  setLock: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  getOne: jest.fn().mockResolvedValue(null),
  getMany: jest.fn().mockResolvedValue([]),
  getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
  getRawOne: jest.fn().mockResolvedValue({ maxSeq: null }),
  ...overrides,
});

describe('computeReclassifiedUnitCost', () => {
  it('reparte el valor que sale entre la cantidad que entra', () => {
    // 1 pieza de $1,200 → 12 pies: $100 c/u
    expect(computeReclassifiedUnitCost(1200, 1, 12)).toBe(100);
    // misma unidad y cantidad: mismo costo
    expect(computeReclassifiedUnitCost(45.5, 12, 12)).toBe(45.5);
  });

  it('sin costo de origen regresa null', () => {
    expect(computeReclassifiedUnitCost(null, 1, 12)).toBeNull();
    expect(computeReclassifiedUnitCost(10, 0, 12)).toBeNull();
  });
});

describe('InventoryAdjustmentService', () => {
  let service: InventoryAdjustmentService;
  let adjustmentRepo: any;
  let lineRepo: any;
  let batchRepo: any;
  let productRepo: any;
  let productUomRepo: any;
  let warehouseRepo: any;
  let stockLedger: { append: jest.Mock };
  let valuation: { resolveFromBatchId: jest.Mock };
  let batchNumbers: { generateBatchNumber: jest.Mock };
  let manager: any;
  let queryRunner: any;

  const draft = (): InventoryAdjustment =>
    ({
      id: 'adj-1',
      tenant_id: tenantId,
      folio: 'AJI-000001',
      warehouse_id: warehouseId,
      status: InventoryAdjustmentStatus.DRAFT,
      created_by: userId,
      notes: null,
    }) as InventoryAdjustment;

  const sourceBatch = (available = 1): InventoryBatch =>
    ({
      id: 'src-1',
      tenant_id: tenantId,
      warehouse_id: warehouseId,
      product_id: 'prod-wrong',
      uom_id: 'uom-piece',
      batch_number: 'MZN-CEN-00010',
      available_quantity: available,
      pedimento_number: '264035916004053',
      pedimento_entries: null,
    }) as unknown as InventoryBatch;

  beforeEach(() => {
    adjustmentRepo = {
      createQueryBuilder: jest.fn().mockReturnValue(qbChain({ getOne: jest.fn().mockResolvedValue({ ...draft(), lines: [] }) })),
      findOne: jest.fn().mockResolvedValue(draft()),
      save: jest.fn(async (entity) => entity),
      create: jest.fn((data) => data),
    };
    lineRepo = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn(),
      create: jest.fn((data) => data),
      save: jest.fn(async (entity) => entity),
      delete: jest.fn(),
    };
    batchRepo = { findOne: jest.fn(), createQueryBuilder: jest.fn().mockReturnValue(qbChain()) };
    productRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 'prod-ok',
        tenant_id: tenantId,
        name: 'BARRA BASI-K CALCUTTA',
        sku: 'KB492501',
        is_active: true,
        item_kind: 'goods',
      }),
    };
    productUomRepo = {
      find: jest.fn().mockResolvedValue([{ product_id: 'prod-ok', uom_catalog_id: 'uom-foot', is_base: true }]),
    };
    warehouseRepo = { findOne: jest.fn().mockResolvedValue({ id: warehouseId, status: 'active' }) };
    stockLedger = { append: jest.fn().mockResolvedValue({}) };
    valuation = { resolveFromBatchId: jest.fn() };
    batchNumbers = { generateBatchNumber: jest.fn().mockResolvedValue('MZN-CEN-00099') };
    manager = {
      createQueryBuilder: jest.fn(),
      find: jest.fn(),
      create: jest.fn((_cls, data) => data),
      save: jest.fn(async (_cls, data) => data),
    };
    queryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager,
    };
    const dataSource = { createQueryRunner: jest.fn().mockReturnValue(queryRunner), manager: {} } as any;
    const s3 = { uploadEntityFile: jest.fn(), deleteFile: jest.fn(), getSignedUrl: jest.fn() } as any;

    service = new InventoryAdjustmentService(
      adjustmentRepo,
      lineRepo,
      batchRepo,
      productRepo,
      productUomRepo,
      warehouseRepo,
      stockLedger as any,
      valuation as any,
      batchNumbers as any,
      s3,
      dataSource,
    );
  });

  describe('renglones en borrador', () => {
    it('la entrada manual exige costo unitario', async () => {
      await expect(
        service.addLine(
          'adj-1',
          {
            line_type: InventoryAdjustmentLineType.MANUAL_ENTRY,
            reason: InventoryAdjustmentReason.COUNT_SURPLUS,
            product_id: 'prod-ok',
            quantity: 12,
          },
          tenantId,
        ),
      ).rejects.toThrow('Captura el costo unitario');
    });

    it('el motivo "Otro" exige nota', async () => {
      await expect(
        service.addLine(
          'adj-1',
          {
            line_type: InventoryAdjustmentLineType.MANUAL_ENTRY,
            reason: InventoryAdjustmentReason.OTHER,
            product_id: 'prod-ok',
            quantity: 12,
            unit_cost_mxn: 80,
          },
          tenantId,
        ),
      ).rejects.toThrow('Escribe una nota');
    });

    it('guarda la entrada manual con la unidad base del producto', async () => {
      await service.addLine(
        'adj-1',
        {
          line_type: InventoryAdjustmentLineType.MANUAL_ENTRY,
          reason: InventoryAdjustmentReason.COUNT_SURPLUS,
          product_id: 'prod-ok',
          quantity: 12,
          unit_cost_mxn: 80,
        },
        tenantId,
      );
      expect(lineRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ uom_id: 'uom-foot', quantity: 12, unit_cost_mxn: 80, source_batch_id: null }),
      );
    });

    it('la reclasificación no puede sacar más de lo que tiene el lote', async () => {
      batchRepo.findOne.mockResolvedValue(sourceBatch(1));
      await expect(
        service.addLine(
          'adj-1',
          {
            line_type: InventoryAdjustmentLineType.RECLASSIFICATION,
            reason: InventoryAdjustmentReason.CAPTURE_ERROR,
            source_batch_id: 'src-1',
            source_quantity: 2,
            product_id: 'prod-ok',
            quantity: 12,
          },
          tenantId,
        ),
      ).rejects.toThrow('solo tiene 1.000 disponibles');
    });

    it('la reclasificación no acepta el mismo producto y unidad', async () => {
      batchRepo.findOne.mockResolvedValue({ ...sourceBatch(5), product_id: 'prod-ok', uom_id: 'uom-foot' });
      await expect(
        service.addLine(
          'adj-1',
          {
            line_type: InventoryAdjustmentLineType.RECLASSIFICATION,
            reason: InventoryAdjustmentReason.CAPTURE_ERROR,
            source_batch_id: 'src-1',
            source_quantity: 1,
            product_id: 'prod-ok',
            quantity: 12,
          },
          tenantId,
        ),
      ).rejects.toThrow('ya es de ese producto');
    });

    it('no se editan renglones fuera de borrador', async () => {
      adjustmentRepo.findOne.mockResolvedValue({ ...draft(), status: InventoryAdjustmentStatus.SUBMITTED });
      await expect(
        service.addLine(
          'adj-1',
          {
            line_type: InventoryAdjustmentLineType.MANUAL_ENTRY,
            reason: InventoryAdjustmentReason.COUNT_SURPLUS,
            product_id: 'prod-ok',
            quantity: 1,
            unit_cost_mxn: 1,
          },
          tenantId,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('autorizar', () => {
    const reclassLine = (): InventoryAdjustmentLine =>
      ({
        id: 'line-1',
        inventory_adjustment_id: 'adj-1',
        line_type: InventoryAdjustmentLineType.RECLASSIFICATION,
        reason: InventoryAdjustmentReason.CAPTURE_ERROR,
        notes: 'Se capturó como HPL 4925-01',
        source_batch_id: 'src-1',
        source_quantity: 1,
        product_id: 'prod-ok',
        uom_id: 'uom-foot',
        quantity: 12,
        unit_cost_mxn: null,
      }) as unknown as InventoryAdjustmentLine;

    const submitted = () => ({ ...draft(), status: InventoryAdjustmentStatus.SUBMITTED });

    it('reclasifica: baja el origen, crea el lote con el costo heredado y escribe el kardex', async () => {
      const source = sourceBatch(3);
      manager.createQueryBuilder
        .mockReturnValueOnce(qbChain({ getOne: jest.fn().mockResolvedValue(submitted()) }))
        .mockReturnValueOnce(qbChain({ getOne: jest.fn().mockResolvedValue(source) }));
      manager.find.mockResolvedValue([reclassLine()]);
      valuation.resolveFromBatchId
        .mockResolvedValueOnce({ unitCostMxn: 1200, unitSalePriceMxn: 2000 })
        .mockResolvedValueOnce({ unitCostMxn: 100, unitSalePriceMxn: 272.64 });

      await service.authorize('adj-1', {}, tenantId, 'admin-1');

      expect(source.available_quantity).toBe(2);
      const createdBatch = manager.save.mock.calls.find(
        ([cls, data]: [unknown, any]) => cls === InventoryBatch && data.batch_number === 'MZN-CEN-00099',
      )?.[1];
      expect(createdBatch).toEqual(
        expect.objectContaining({
          product_id: 'prod-ok',
          uom_id: 'uom-foot',
          initial_quantity: 12,
          available_quantity: 12,
          unit_cost_mxn: 100,
          source_tag_identifier: 'AJUSTE',
          pedimento_number: '264035916004053',
        }),
      );

      expect(stockLedger.append).toHaveBeenCalledTimes(2);
      const [out] = stockLedger.append.mock.calls[0];
      const [inn] = stockLedger.append.mock.calls[1];
      expect(out).toEqual(
        expect.objectContaining({
          productId: 'prod-wrong',
          quantityDelta: -1,
          unitCostMxn: 1200,
          movementType: InventoryStockLedgerMovementType.RECLASSIFICATION,
          referenceFolio: 'AJI-000001',
        }),
      );
      expect(inn).toEqual(
        expect.objectContaining({
          productId: 'prod-ok',
          quantityDelta: 12,
          unitCostMxn: 100,
          movementType: InventoryStockLedgerMovementType.RECLASSIFICATION,
        }),
      );
      // valor que sale = valor que entra
      expect(out.unitCostMxn * Math.abs(out.quantityDelta)).toBe(inn.unitCostMxn * inn.quantityDelta);

      const savedAdjustment = manager.save.mock.calls.find(([cls]: [unknown]) => cls === InventoryAdjustment)?.[1];
      expect(savedAdjustment).toEqual(
        expect.objectContaining({ status: InventoryAdjustmentStatus.POSTED, authorized_by: 'admin-1' }),
      );
      expect(queryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('si el origen ya no alcanza, no aplica nada', async () => {
      manager.createQueryBuilder
        .mockReturnValueOnce(qbChain({ getOne: jest.fn().mockResolvedValue(submitted()) }))
        .mockReturnValueOnce(qbChain({ getOne: jest.fn().mockResolvedValue(sourceBatch(0.5)) }));
      manager.find.mockResolvedValue([reclassLine()]);

      await expect(service.authorize('adj-1', {}, tenantId, 'admin-1')).rejects.toThrow(
        'solo tiene 0.500 disponibles',
      );
      expect(stockLedger.append).not.toHaveBeenCalled();
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
    });

    it('entrada manual: crea el lote con el costo capturado', async () => {
      manager.createQueryBuilder.mockReturnValueOnce(
        qbChain({ getOne: jest.fn().mockResolvedValue(submitted()) }),
      );
      manager.find.mockResolvedValue([
        {
          ...reclassLine(),
          line_type: InventoryAdjustmentLineType.MANUAL_ENTRY,
          reason: InventoryAdjustmentReason.COUNT_SURPLUS,
          source_batch_id: null,
          source_quantity: null,
          unit_cost_mxn: 80,
        },
      ]);
      valuation.resolveFromBatchId.mockResolvedValue({ unitCostMxn: 80, unitSalePriceMxn: null });

      await service.authorize('adj-1', {}, tenantId, 'admin-1');

      expect(stockLedger.append).toHaveBeenCalledTimes(1);
      expect(stockLedger.append.mock.calls[0][0]).toEqual(
        expect.objectContaining({
          quantityDelta: 12,
          unitCostMxn: 80,
          movementType: InventoryStockLedgerMovementType.MANUAL_ENTRY,
        }),
      );
    });

    it('solo se autoriza un ajuste en autorización', async () => {
      manager.createQueryBuilder.mockReturnValueOnce(
        qbChain({ getOne: jest.fn().mockResolvedValue(draft()) }),
      );
      await expect(service.authorize('adj-1', {}, tenantId, 'admin-1')).rejects.toThrow(
        'Solo se puede autorizar',
      );
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
    });
  });

  describe('enviar, rechazar y cancelar', () => {
    it('no se envía sin renglones', async () => {
      await expect(service.submit('adj-1', tenantId, userId)).rejects.toThrow('al menos un renglón');
    });

    it('rechazar regresa a borrador con el motivo', async () => {
      adjustmentRepo.findOne.mockResolvedValue({ ...draft(), status: InventoryAdjustmentStatus.SUBMITTED });
      await service.reject('adj-1', { reason: 'Falta la foto' }, tenantId, 'admin-1');
      expect(adjustmentRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: InventoryAdjustmentStatus.DRAFT,
          rejection_reason: 'Falta la foto',
          rejected_by: 'admin-1',
          submitted_at: null,
        }),
      );
    });

    it('no se cancela un ajuste autorizado', async () => {
      adjustmentRepo.findOne.mockResolvedValue({ ...draft(), status: InventoryAdjustmentStatus.POSTED });
      await expect(service.cancel('adj-1', {}, tenantId, userId)).rejects.toThrow('autorizado');
    });
  });
});

describe('InventoryAdjustmentController (inyección)', () => {
  it('arma el controlador con sus dependencias', async () => {

    const moduleRef = await Test.createTestingModule({
      controllers: [InventoryAdjustmentController],
      providers: [
        InventoryAdjustmentService,
        ...[InventoryAdjustment, InventoryAdjustmentLine, InventoryBatch, Product, ProductUoM, Warehouse].map(
          (entity) => ({ provide: getRepositoryToken(entity), useValue: {} }),
        ),
        { provide: InventoryStockLedgerService, useValue: {} },
        { provide: InventoryStockLedgerValuationService, useValue: {} },
        { provide: BatchNumberGeneratorService, useValue: {} },
        { provide: S3Service, useValue: {} },
        { provide: DataSource, useValue: {} },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionGuard)
      .useValue({ canActivate: () => true })
      .compile();

    expect(moduleRef.get(InventoryAdjustmentController)).toBeDefined();
  });
});
