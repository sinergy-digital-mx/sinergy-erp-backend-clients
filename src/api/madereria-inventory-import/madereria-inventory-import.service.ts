import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, QueryFailedError, Repository, Brackets } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { FiscalConfiguration } from '../../entities/billing/fiscal-configuration.entity';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { Product } from '../../entities/products/product.entity';
import { ProductUoM } from '../../entities/products/product-uom.entity';
import { ProductPrice } from '../../entities/products/product-price.entity';
import { ProductVendorCost } from '../../entities/products/product-vendor-cost.entity';
import { PriceList } from '../../entities/products/price-list.entity';
import { Vendor } from '../../entities/vendor/vendor.entity';
import { VendorType } from '../../entities/vendor/vendor-type.enum';
import { UoMCatalog } from '../../entities/uom-catalog/uom-catalog.entity';
import { InventoryBatch } from '../../entities/purchase-orders/inventory-batch.entity';
import { InventoryStockLedgerMovementType } from '../../entities/inventory/inventory-stock-ledger-movement-type.enum';
import { InventoryStockLedgerService } from '../inventory/services/inventory-stock-ledger.service';
import { InventoryStockLedgerValuationService } from '../inventory/services/inventory-stock-ledger-valuation.service';
import { BatchNumberGeneratorService } from '../purchase-orders/services/batch-number-generator.service';
import {
  DEFAULT_IEPS_PERCENTAGE,
  DEFAULT_IVA_PERCENTAGE,
  DEFAULT_UOM_NAME,
  IMPORT_VENDOR_NAME,
  MADERERIA_ORGANIZATION_ID,
  StockMode,
} from './madereria-inventory-import.constants';
import {
  InventoryExcelRow,
  parseMadereriaInventoryExcel,
  selectPrimaryPedimento,
  uomMatchKey,
} from './excel-inventory.parser';
import {
  createImportJob,
  getImportJob,
  hasActiveImportJob,
  ImportInventoryJob,
  ImportInventoryJobResult,
  updateImportJob,
} from './import-job.store';
import { OrganizationResetService } from './organization-reset.service';

export type ImportInventoryResult = ImportInventoryJobResult;

type UomCatalogLookup = {
  idsByKey: Map<string, string>;
  piezaId: string;
  created: string[];
};

@Injectable()
export class MadereriaInventoryImportService {
  private readonly logger = new Logger(MadereriaInventoryImportService.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(FiscalConfiguration)
    private readonly fiscalRepository: Repository<FiscalConfiguration>,
    @InjectRepository(BillingBranch)
    private readonly branchRepository: Repository<BillingBranch>,
    @InjectRepository(Warehouse)
    private readonly warehouseRepository: Repository<Warehouse>,
    private readonly batchNumberGenerator: BatchNumberGeneratorService,
    private readonly stockLedger: InventoryStockLedgerService,
    private readonly valuation: InventoryStockLedgerValuationService,
    private readonly organizationReset: OrganizationResetService,
  ) {}

  assertOrganization(organizationId: string): void {
    if (organizationId !== MADERERIA_ORGANIZATION_ID) {
      throw new ForbiddenException(
        'Este módulo solo está disponible para Madereria Zona Norte',
      );
    }
  }

  /**
   * Valida archivo/contexto, crea job y corre la importación en background.
   * La UI hace poll a getJobStatus.
   */
  async startImportJob(params: {
    organizationId: string;
    userId: string;
    fiscalConfigurationId: string;
    billingBranchId: string;
    warehouseId: string;
    stockMode?: StockMode;
    file: Express.Multer.File;
  }): Promise<ImportInventoryJob> {
    this.assertOrganization(params.organizationId);
    this.assertExcelFile(params.file);

    const warehouse = await this.assertWarehouseContext(
      params.organizationId,
      params.fiscalConfigurationId,
      params.billingBranchId,
      params.warehouseId,
    );

    let rows: InventoryExcelRow[];
    try {
      rows = parseMadereriaInventoryExcel(params.file.buffer);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'No se pudo leer el Excel',
      );
    }

    if (!rows.length) {
      throw new BadRequestException('El Excel no tiene renglones de inventario');
    }

    if (!params.stockMode && (await this.getWarehouseStock(warehouse.id, params.organizationId)).batches > 0) {
      throw new BadRequestException(
        'Este almacén ya tiene existencia. Recarga la página y elige si se suma o se reemplaza.',
      );
    }

    // Después de las esperas de arriba y antes de crear el trabajo: no se cruzan dos importaciones ni un borrado.
    if (this.organizationReset.isRunning()) {
      throw new BadRequestException('Se están borrando los datos de prueba. Espera a que termine.');
    }
    if (hasActiveImportJob(params.organizationId)) {
      throw new BadRequestException('Ya hay una importación en curso. Espera a que termine.');
    }

    const job = createImportJob({
      id: uuidv4(),
      organizationId: params.organizationId,
      userId: params.userId,
      total: rows.length,
    });

    setImmediate(() => {
      this.runImportJob(job.id, {
        organizationId: params.organizationId,
        userId: params.userId,
        warehouse,
        rows,
        stockMode: params.stockMode ?? 'add',
      }).catch((err) => {
        this.logger.error(`Import job ${job.id} failed`, err);
        updateImportJob(job.id, {
          status: 'failed',
          message: 'Error al importar',
          error: err instanceof Error ? err.message : 'Error desconocido',
        });
      });
    });

    return job;
  }

  getJobStatus(jobId: string, organizationId: string): ImportInventoryJob {
    this.assertOrganization(organizationId);
    const job = getImportJob(jobId, organizationId);
    if (!job) {
      throw new NotFoundException('Trabajo de importación no encontrado');
    }
    return job;
  }

  /** Existencia que ya tiene el almacén, para preguntar si se suma o se reemplaza. */
  async getWarehouseStock(warehouseId: string, organizationId: string) {
    this.assertOrganization(organizationId);
    const row = await this.dataSource
      .getRepository(InventoryBatch)
      .createQueryBuilder('batch')
      .select('COUNT(*)', 'batches')
      .addSelect('COUNT(DISTINCT batch.product_id)', 'products')
      .where('batch.tenant_id = :organizationId', { organizationId })
      .andWhere('batch.warehouse_id = :warehouseId', { warehouseId })
      .andWhere('batch.available_quantity > 0')
      .getRawOne<{ batches: string; products: string }>();
    return { batches: Number(row?.batches ?? 0), products: Number(row?.products ?? 0) };
  }

  /** Compat: import síncrono (tests / uso interno). */
  async importFile(params: {
    organizationId: string;
    userId: string;
    fiscalConfigurationId: string;
    billingBranchId: string;
    warehouseId: string;
    file: Express.Multer.File;
  }): Promise<ImportInventoryResult> {
    this.assertOrganization(params.organizationId);
    this.assertExcelFile(params.file);

    const warehouse = await this.assertWarehouseContext(
      params.organizationId,
      params.fiscalConfigurationId,
      params.billingBranchId,
      params.warehouseId,
    );

    let rows: InventoryExcelRow[];
    try {
      rows = parseMadereriaInventoryExcel(params.file.buffer);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'No se pudo leer el Excel',
      );
    }

    return this.executeImport({
      organizationId: params.organizationId,
      userId: params.userId,
      warehouse,
      rows,
      stockMode: 'add',
    });
  }

  private async runImportJob(
    jobId: string,
    params: {
      organizationId: string;
      userId: string;
      warehouse: Warehouse;
      rows: InventoryExcelRow[];
      stockMode: StockMode;
    },
  ): Promise<void> {
    updateImportJob(jobId, {
      status: 'processing',
      message: `Importando 0 de ${params.rows.length}`,
      processed: 0,
    });

    try {
      const result = await this.executeImport({
        organizationId: params.organizationId,
        userId: params.userId,
        warehouse: params.warehouse,
        rows: params.rows,
        stockMode: params.stockMode,
        onReplacing: () => updateImportJob(jobId, { current_sku: null, message: 'Dejando en cero la existencia anterior…' }),
        onProgress: (processed, total, sku) => {
          updateImportJob(jobId, {
            status: 'processing',
            processed,
            total,
            current_sku: sku,
            message: `Importando ${processed} de ${total}`,
          });
        },
      });

      updateImportJob(jobId, {
        status: 'completed',
        processed: result.file_rows,
        current_sku: null,
        message: `Listo: ${result.file_rows} renglones`,
        result,
        error: null,
      });
    } catch (error) {
      updateImportJob(jobId, {
        status: 'failed',
        message: 'Error al importar',
        error: error instanceof Error ? error.message : 'Error desconocido',
      });
      throw error;
    }
  }

  private async executeImport(params: {
    organizationId: string;
    userId: string;
    warehouse: Warehouse;
    rows: InventoryExcelRow[];
    stockMode: StockMode;
    onReplacing?: () => void;
    onProgress?: (processed: number, total: number, sku: string | null) => void;
  }): Promise<ImportInventoryResult> {
    return this.dataSource.transaction(async (manager) => {
      const vendor = await this.ensureImportVendor(manager, params.organizationId);
      const priceList = await this.ensurePriceList(manager, params.organizationId);
      const uomCatalog = await this.ensureUomCatalog(
        manager,
        params.organizationId,
        params.rows,
      );

      const result = this.emptyResult(params.warehouse, params.rows.length);
      result.uoms_created = uomCatalog.created;

      const importedBatchIds: string[] = [];
      let processed = 0;
      for (const row of params.rows) {
        try {
          // Cada renglón entra completo (producto, precio, costo, lote y kardex) o no entra.
          const rowResult = this.emptyResult(params.warehouse, 0);
          const batchId = await manager.transaction((rowManager) =>
            this.importRow(rowManager, {
              organizationId: params.organizationId,
              userId: params.userId,
              warehouseId: params.warehouse.id,
              vendorId: vendor.id,
              priceListId: priceList.id,
              uomCatalogId: this.resolveRowUomId(row, uomCatalog),
              piezaUomId: uomCatalog.piezaId,
              row,
              result: rowResult,
            }),
          );
          this.addRowResult(result, rowResult);
          if (batchId) importedBatchIds.push(batchId);
        } catch (error) {
          this.logger.warn(`Renglón ${row.row_number} (${row.sku}): ${error instanceof Error ? error.message : error}`);
          result.errors.push({
            sku: row.sku,
            row_number: row.row_number,
            message:
              error instanceof Error && !(error instanceof QueryFailedError)
                ? error.message
                : 'No se pudo guardar este renglón',
          });
        }
        processed += 1;
        params.onProgress?.(processed, params.rows.length, row.sku);
      }

      if (params.stockMode === 'replace') {
        // Con renglones sin entrar, reemplazar borraría existencia que sí está en el archivo: se cancela todo.
        if (result.errors.length) {
          throw new BadRequestException(this.replaceCancelledMessage(result.errors));
        }
        params.onReplacing?.();
        result.batches_replaced = await this.clearPreviousStock(manager, {
          organizationId: params.organizationId,
          userId: params.userId,
          warehouseId: params.warehouse.id,
          importedBatchIds: new Set(importedBatchIds),
        });
      }
      return result;
    });
  }

  private replaceCancelledMessage(errors: ImportInventoryResult['errors']): string {
    const sample = errors.slice(0, 5).map((item) => `fila ${item.row_number} (${item.sku})`).join(', ');
    const more = errors.length > 5 ? ` y ${errors.length - 5} más` : '';
    return `No se cambió nada: no se pudo guardar ${sample}${more}. Corrige el archivo e impórtalo otra vez.`;
  }

  /**
   * Deja en cero lo que el almacén tenía antes de esta importación, también lo que no viene en el archivo.
   * Los lotes no se borran: conservan su historial y cada baja queda en el kardex.
   */
  private async clearPreviousStock(
    manager: EntityManager,
    ctx: { organizationId: string; userId: string; warehouseId: string; importedBatchIds: Set<string> },
  ): Promise<number> {
    const batches = await manager
      .createQueryBuilder(InventoryBatch, 'batch')
      .where('batch.tenant_id = :organizationId', { organizationId: ctx.organizationId })
      .andWhere('batch.warehouse_id = :warehouseId', { warehouseId: ctx.warehouseId })
      .andWhere('batch.available_quantity > 0')
      .orderBy('batch.id', 'ASC')
      .setLock('pessimistic_write')
      .getMany();
    const previous = batches.filter((batch) => !ctx.importedBatchIds.has(batch.id));

    const start = Date.now();
    const movements = new Map<string, number>();
    for (const batch of previous) {
      const { unitCostMxn, unitSalePriceMxn } = await this.valuation.resolveFromBatchId(
        ctx.organizationId,
        batch.id,
        manager,
      );
      // El kardex ordena por segundo: un segundo por lote del mismo producto para que el saldo se encadene bien.
      const key = `${batch.product_id}:${batch.uom_id}`;
      const order = (movements.get(key) ?? 0) + 1;
      movements.set(key, order);
      await this.stockLedger.append(
        {
          tenantId: ctx.organizationId,
          productId: batch.product_id,
          warehouseId: batch.warehouse_id,
          uomId: batch.uom_id,
          inventoryBatchId: batch.id,
          movementType: InventoryStockLedgerMovementType.AUDIT_ADJUSTMENT,
          quantityDelta: -Number(batch.available_quantity),
          unitCostMxn,
          unitSalePriceMxn,
          occurredAt: new Date(start + order * 1000),
          referenceType: 'inventory_batch',
          referenceId: batch.id,
          referenceFolio: batch.batch_number,
          createdBy: ctx.userId,
          notes: 'Existencia reemplazada por la importación de inventario',
        },
        manager,
      );
      await manager.update(InventoryBatch, { id: batch.id }, { available_quantity: 0 });
    }
    return previous.length;
  }

  private emptyResult(warehouse: Warehouse, fileRows: number): ImportInventoryResult {
    return {
      warehouse_id: warehouse.id,
      warehouse_name: warehouse.name,
      file_rows: fileRows,
      products_existing: 0,
      products_created: [],
      prices_created: 0,
      prices_kept: 0,
      costs_created: 0,
      costs_updated: 0,
      batches_created: 0,
      batches_replaced: 0,
      sat_claves_saved: 0,
      uoms_created: [],
      skipped: [],
      errors: [],
    };
  }

  private addRowResult(total: ImportInventoryResult, row: ImportInventoryResult): void {
    total.products_existing += row.products_existing;
    total.prices_created += row.prices_created;
    total.prices_kept += row.prices_kept;
    total.costs_created += row.costs_created;
    total.costs_updated += row.costs_updated;
    total.batches_created += row.batches_created;
    total.sat_claves_saved += row.sat_claves_saved;
    total.products_created.push(...row.products_created);
    total.skipped.push(...row.skipped);
  }

  private assertExcelFile(file?: Express.Multer.File): void {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Adjunta el archivo Excel de inventario');
    }
    const name = (file.originalname || '').toLowerCase();
    if (!name.endsWith('.xls') && !name.endsWith('.xlsx')) {
      throw new BadRequestException('Solo se aceptan archivos .xls o .xlsx');
    }
  }

  private async assertWarehouseContext(
    organizationId: string,
    fiscalId: string,
    branchId: string,
    warehouseId: string,
  ): Promise<Warehouse> {
    const fiscal = await this.fiscalRepository.findOne({
      where: { id: fiscalId, tenant_id: organizationId },
    });
    if (!fiscal) {
      throw new NotFoundException('Razón social no encontrada');
    }

    const branch = await this.branchRepository.findOne({
      where: { id: branchId, fiscal_configuration_id: fiscalId },
    });
    if (!branch) {
      throw new NotFoundException('La sucursal no pertenece a esa razón social');
    }

    const warehouse = await this.warehouseRepository.findOne({
      where: { id: warehouseId, tenant_id: organizationId },
    });
    if (!warehouse || warehouse.billing_branch_id !== branchId) {
      throw new NotFoundException('El almacén no pertenece a esa sucursal');
    }

    return warehouse;
  }

  private async importRow(
    manager: EntityManager,
    ctx: {
      organizationId: string;
      userId: string;
      warehouseId: string;
      vendorId: string;
      priceListId: string;
      uomCatalogId: string;
      piezaUomId: string;
      row: InventoryExcelRow;
      result: ImportInventoryResult;
    },
  ): Promise<string | null> {
    const { row, result } = ctx;
    let created = false;
    let product = await this.findProduct(manager, ctx.organizationId, row);

    if (!product) {
      product = await this.createProduct(manager, ctx.organizationId, row);
      created = true;
      result.products_created.push({
        sku: product.sku,
        name: product.name,
        row_number: row.row_number,
        uom: row.uom,
        sat_clave: row.sat_clave,
        price: row.price,
        cost: row.cost,
        quantity: row.quantity,
      });
      if (row.sat_clave) {
        result.sat_claves_saved += 1;
      }
    } else {
      result.products_existing += 1;
      if (row.sat_clave && product.sat_clave !== row.sat_clave) {
        product.sat_clave = row.sat_clave;
        await manager.getRepository(Product).save(product);
        result.sat_claves_saved += 1;
      }
    }

    const productUom = await this.ensureProductUom(
      manager,
      product.id,
      ctx.uomCatalogId,
      ctx.piezaUomId,
    );

    if (row.price != null && row.price > 0) {
      const priceAction = await this.ensurePriceIfMissing(
        manager,
        product.id,
        ctx.priceListId,
        productUom.id,
        row.price,
      );
      if (priceAction === 'created') {
        result.prices_created += 1;
      } else if (priceAction === 'different') {
        result.prices_kept += 1;
      }
    }

    if (row.cost != null && row.cost > 0) {
      const costAction = await this.upsertImportCost(
        manager,
        product.id,
        ctx.vendorId,
        productUom.id,
        row.cost,
      );
      if (costAction === 'created') {
        result.costs_created += 1;
      } else {
        result.costs_updated += 1;
      }
    }

    if (row.quantity == null || row.quantity <= 0) {
      result.skipped.push({
        sku: row.sku,
        row_number: row.row_number,
        reason: created
          ? 'Producto creado; cantidad 0, sin lote'
          : 'Cantidad 0 o vacía, sin lote',
      });
      return null;
    }

    const batchNumber = await this.batchNumberGenerator.generateBatchNumber(
      ctx.warehouseId,
      ctx.organizationId,
      manager,
    );

    const pedimentos = row.pedimentos ?? [];
    const primaryPedimento = selectPrimaryPedimento(pedimentos);
    const batchRepo = manager.getRepository(InventoryBatch);
    const unitCost = row.cost != null && row.cost > 0 ? row.cost : null;
    const batch = await batchRepo.save(
      batchRepo.create({
        tenant_id: ctx.organizationId,
        batch_number: batchNumber,
        source_tag_identifier: 'IMPORTACION',
        pedimento_number: primaryPedimento?.number ?? null,
        pedimento_entries: pedimentos.length ? pedimentos : null,
        warehouse_id: ctx.warehouseId,
        product_id: product.id,
        uom_id: productUom.uom_catalog_id,
        initial_quantity: row.quantity,
        available_quantity: row.quantity,
        unit_cost_mxn: unitCost,
        created_by: ctx.userId,
      }),
    );
    await this.stockLedger.append(
      {
        tenantId: ctx.organizationId,
        productId: product.id,
        warehouseId: ctx.warehouseId,
        uomId: productUom.uom_catalog_id,
        inventoryBatchId: batch.id,
        movementType: InventoryStockLedgerMovementType.IMPORT,
        quantityDelta: row.quantity,
        unitCostMxn: unitCost,
        unitSalePriceMxn: row.price,
        referenceType: 'inventory_batch',
        referenceId: batch.id,
        referenceFolio: batch.batch_number,
        createdBy: ctx.userId,
        notes: 'Importación de inventario',
      },
      manager,
    );
    result.batches_created += 1;
    return batch.id;
  }

  private async findProduct(
    manager: EntityManager,
    organizationId: string,
    row: InventoryExcelRow,
  ): Promise<Product | null> {
    const repo = manager.getRepository(Product);
    const found = await repo
      .createQueryBuilder('product')
      .where('product.tenant_id = :organizationId', { organizationId })
      .andWhere(
        new Brackets((qb) => {
          qb.where('LOWER(product.sku) = LOWER(:sku)', { sku: row.sku }).orWhere(
            'LOWER(product.external_sku) = LOWER(:sku)',
            { sku: row.sku },
          );
        }),
      )
      .getOne();
    if (found || !row.alternate_sku) {
      return found;
    }
    return repo
      .createQueryBuilder('product')
      .where('product.tenant_id = :organizationId', { organizationId })
      .andWhere(
        new Brackets((qb) => {
          qb.where('LOWER(product.sku) = LOWER(:alt)', {
            alt: row.alternate_sku,
          }).orWhere('LOWER(product.external_sku) = LOWER(:alt)', {
            alt: row.alternate_sku,
          });
        }),
      )
      .getOne();
  }

  private async createProduct(
    manager: EntityManager,
    organizationId: string,
    row: InventoryExcelRow,
  ): Promise<Product> {
    const productRepo = manager.getRepository(Product);
    return productRepo.save(
      productRepo.create({
        tenant_id: organizationId,
        sku: row.sku.slice(0, 255),
        external_sku: null,
        name: row.name.slice(0, 255),
        description: row.name,
        sat_clave: row.sat_clave,
        is_active: true,
      }),
    );
  }

  private async ensureProductUom(
    manager: EntityManager,
    productId: string,
    uomCatalogId: string,
    piezaUomId: string,
  ): Promise<ProductUoM> {
    const repo = manager.getRepository(ProductUoM);
    const rows = await repo.find({ where: { product_id: productId } });
    const match = rows.find((row) => row.uom_catalog_id === uomCatalogId);
    if (match) {
      if (!rows.some((row) => row.is_base)) {
        match.is_base = true;
        await repo.save(match);
      }
      return match;
    }

    const onlyDefaultPieza =
      rows.length === 1 &&
      rows[0].uom_catalog_id === piezaUomId &&
      uomCatalogId !== piezaUomId;
    if (onlyDefaultPieza) {
      rows[0].uom_catalog_id = uomCatalogId;
      rows[0].is_base = true;
      return repo.save(rows[0]);
    }

    return repo.save(
      repo.create({
        product_id: productId,
        uom_catalog_id: uomCatalogId,
        factor: 1,
        is_base: rows.length === 0,
        parent_uom_id: null,
      }),
    );
  }

  private async ensurePriceIfMissing(
    manager: EntityManager,
    productId: string,
    priceListId: string,
    productUomId: string,
    price: number,
  ): Promise<'created' | 'same' | 'different'> {
    const repo = manager.getRepository(ProductPrice);
    const existing = await repo.findOne({
      where: { product_id: productId, price_list_id: priceListId, product_uom_id: productUomId },
    });
    if (existing) {
      return Math.abs(Number(existing.price) - price) < 0.005 ? 'same' : 'different';
    }
    const totals = this.calculateTotals(price);
    await repo.save(
      repo.create({
        product_id: productId,
        price_list_id: priceListId,
        product_uom_id: productUomId,
        price,
        iva_percentage: DEFAULT_IVA_PERCENTAGE,
        ieps_percentage: DEFAULT_IEPS_PERCENTAGE,
        ...totals,
      }),
    );
    return 'created';
  }

  private async upsertImportCost(
    manager: EntityManager,
    productId: string,
    vendorId: string,
    productUomId: string,
    cost: number,
  ): Promise<'created' | 'updated'> {
    const repo = manager.getRepository(ProductVendorCost);
    const existing = await repo.findOne({
      where: { product_id: productId, vendor_id: vendorId, product_uom_id: productUomId },
    });
    const totals = this.calculateTotals(cost);
    if (existing) {
      Object.assign(existing, {
        cost,
        iva_percentage: DEFAULT_IVA_PERCENTAGE,
        ieps_percentage: DEFAULT_IEPS_PERCENTAGE,
        ...totals,
      });
      await repo.save(existing);
      return 'updated';
    }
    await repo.save(
      repo.create({
        product_id: productId,
        vendor_id: vendorId,
        product_uom_id: productUomId,
        cost,
        iva_percentage: DEFAULT_IVA_PERCENTAGE,
        ieps_percentage: DEFAULT_IEPS_PERCENTAGE,
        ...totals,
      }),
    );
    return 'created';
  }

  private async ensureImportVendor(
    manager: EntityManager,
    organizationId: string,
  ): Promise<Vendor> {
    const repo = manager.getRepository(Vendor);
    const existing = await repo
      .createQueryBuilder('vendor')
      .where('vendor.tenant_id = :organizationId', { organizationId })
      .andWhere('(UPPER(vendor.company_name) = :name OR UPPER(vendor.name) = :name)', { name: IMPORT_VENDOR_NAME })
      .getOne();
    if (existing) {
      return existing;
    }
    return repo.save(
      repo.create({
        tenant_id: organizationId,
        name: IMPORT_VENDOR_NAME,
        company_name: IMPORT_VENDOR_NAME,
        vendor_type: VendorType.NATIONAL,
        status: 'active',
        // BD exige varios campos NOT NULL sin default (entidad marca nullable).
        street: '',
        city: '',
        state: '',
        zip_code: '',
        country: 'México',
        razon_social: IMPORT_VENDOR_NAME,
        rfc: '',
        legal_name: IMPORT_VENDOR_NAME,
        tax_id: '',
      }),
    );
  }

  private async ensurePriceList(
    manager: EntityManager,
    organizationId: string,
  ): Promise<PriceList> {
    const repo = manager.getRepository(PriceList);
    const existing = await repo.findOne({
      where: { tenant_id: organizationId, is_active: true },
      order: { created_at: 'ASC' },
    });
    if (existing) {
      return existing;
    }
    return repo.save(
      repo.create({
        tenant_id: organizationId,
        name: 'General',
        description: 'Lista creada por importación de inventario',
        is_active: true,
      }),
    );
  }

  private resolveRowUomId(row: InventoryExcelRow, catalog: UomCatalogLookup): string {
    if (!row.uom) {
      return catalog.piezaId;
    }
    return catalog.idsByKey.get(uomMatchKey(row.uom)) ?? catalog.piezaId;
  }

  private async ensureUomCatalog(
    manager: EntityManager,
    organizationId: string,
    rows: InventoryExcelRow[],
  ): Promise<UomCatalogLookup> {
    const repo = manager.getRepository(UoMCatalog);
    const existing = await repo.find({ where: { tenant_id: organizationId } });
    const idsByKey = new Map<string, string>();
    for (const uom of existing) {
      const key = uomMatchKey(uom.name);
      if (!idsByKey.has(key)) {
        idsByKey.set(key, uom.id);
      }
    }

    const created: string[] = [];
    const needsPieza = rows.some((row) => {
      if (!row.uom) {
        return true;
      }
      const key = uomMatchKey(row.uom);
      return key === 'PIEZA' || key === 'PZA' || key === 'PZ';
    });

    let resolvedPiezaId = idsByKey.get('PIEZA') ?? idsByKey.get('PZA') ?? idsByKey.get('PZ') ?? '';
    if (needsPieza && !resolvedPiezaId) {
      const saved = await repo.save(
        repo.create({
          tenant_id: organizationId,
          name: DEFAULT_UOM_NAME,
          description: 'Unidad creada por importación de inventario',
        }),
      );
      resolvedPiezaId = saved.id;
      created.push(saved.name);
    }
    if (resolvedPiezaId) {
      idsByKey.set('PIEZA', resolvedPiezaId);
      idsByKey.set('PZA', resolvedPiezaId);
      idsByKey.set('PZ', resolvedPiezaId);
    }

    const seen = new Set<string>(['PIEZA', 'PZA', 'PZ']);
    for (const row of rows) {
      if (!row.uom) {
        continue;
      }
      const key = uomMatchKey(row.uom);
      if (seen.has(key) || idsByKey.has(key)) {
        seen.add(key);
        continue;
      }
      seen.add(key);
      const saved = await repo.save(
        repo.create({
          tenant_id: organizationId,
          name: row.uom,
          description: 'Unidad creada por importación de inventario',
        }),
      );
      idsByKey.set(key, saved.id);
      created.push(saved.name);
    }

    return { idsByKey, piezaId: resolvedPiezaId, created };
  }

  private calculateTotals(amount: number) {
    const subtotal = amount;
    const iva_unit_total = (amount * DEFAULT_IVA_PERCENTAGE) / 100;
    const ieps_unit_total = (amount * DEFAULT_IEPS_PERCENTAGE) / 100;
    return {
      subtotal: Number(subtotal.toFixed(2)),
      iva_unit_total: Number(iva_unit_total.toFixed(2)),
      ieps_unit_total: Number(ieps_unit_total.toFixed(2)),
      total: Number((subtotal + iva_unit_total + ieps_unit_total).toFixed(2)),
    };
  }
}
