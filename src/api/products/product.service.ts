import { comparePriceLists } from './utils/price-list-order.util';
import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PRODUCT_SIZES_SUBMODULE, isSubmoduleEnabled } from '../rbac/utils/tenant-submodule.util';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Product } from '../../entities/products/product.entity';
import { ProductUoM } from '../../entities/products/product-uom.entity';
import { ProductPrice } from '../../entities/products/product-price.entity';
import { ProductDiscount } from '../../entities/products/product-discount.entity';
import { ProductItemKind } from '../../entities/products/product-item-kind.enum';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { PaginatedProductDto } from './dto/paginated-product.dto';
import { S3Service } from '../../common/services/s3.service';
import { UoMCatalogService } from '../uom-catalog/uom-catalog.service';
import {
  applyProductSearchFilter,
  applyProductSearchOrder,
} from '../inventory/utils/product-search-rank.util';
import { findCorrectedProductSearch } from './utils/product-search-correction.util';
import { ProductUsageService } from './services/product-usage.service';
import { SaleUom, buildSaleUoms } from './utils/sale-uoms.util';
import {
  isProductDiscountApplicable,
  mapApplicableProductDiscount,
} from './utils/product-discount.util';
import {
  hasUsdSalePrice,
  loadUsdSaleRate,
  SalePriceCurrency,
  toMxnSalePrice,
} from './utils/sale-price-currency.util';

/** Medidas sin repetir, positivas y ordenadas de menor a mayor (máx. 3 decimales). */
function normalizeMeasureOptions(values: number[] | null | undefined): number[] {
  const unique = new Set<number>();
  for (const value of values ?? []) {
    const n = Math.round(Number(value) * 1000) / 1000;
    if (Number.isFinite(n) && n > 0) unique.add(n);
  }
  return [...unique].sort((a, b) => a - b);
}

/** Unidad de kilo (Kilo, Kilogramo, kg): la que abre "Pesar" en el punto de venta. */
const WEIGHT_UOM_NAME_SQL = `LOWER(TRIM(u.name)) IN ('kg', 'kgs', 'kilo', 'kilos', 'kilogramo', 'kilogramos')`;
const WEIGHT_UOM_EXISTS_SQL = `SELECT 1 FROM product_uoms pu JOIN uom_catalog u ON u.id = pu.uom_catalog_id
  WHERE pu.product_id = product.id AND ${WEIGHT_UOM_NAME_SQL}`;

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductUoM)
    private readonly productUomRepository: Repository<ProductUoM>,
    @InjectRepository(ProductPrice)
    private readonly productPriceRepository: Repository<ProductPrice>,
    @InjectRepository(ProductDiscount)
    private readonly productDiscountRepository: Repository<ProductDiscount>,
    private readonly uomCatalogService: UoMCatalogService,
    private readonly dataSource: DataSource,
    private readonly s3Service: S3Service,
    private readonly productUsage: ProductUsageService,
  ) {}

  /** Mensaje cuando el SKU ya no se puede cambiar (PRD-03). */
  static readonly SKU_LOCKED_HINT =
    'Desactiva este producto y crea uno nuevo con los mismos datos y otro SKU (botón "Duplicar con otro SKU").';

  /** UI histórico manda `sat_code`; el campo real es `sat_clave`. */
  private resolveSatClave(dto: Partial<CreateProductDto & UpdateProductDto>) {
    if (dto.sat_clave !== undefined) return dto.sat_clave;
    if (dto.sat_code !== undefined) return dto.sat_code;
    return undefined;
  }

  /**
   * La clave SAT debe existir en el catálogo oficial (c_ClaveProdServ). Solo se valida cuando cambia,
   * para no bloquear productos importados con claves viejas.
   */
  /** Venta por tamaño solo con el submódulo Tamaños (Productos) prendido para la organización. */
  private async assertSizesAllowed(dto: Partial<CreateProductDto & UpdateProductDto>, tenantId: string) {
    if (dto.sells_by_measure !== true) return;
    const enabled = await isSubmoduleEnabled(
      (sql, params) => this.dataSource.query(sql, params),
      tenantId,
      PRODUCT_SIZES_SUBMODULE,
    );
    if (!enabled) {
      throw new BadRequestException('La venta por tamaño no está activa para tu organización.');
    }
  }

  private async assertSatClave(dto: Partial<CreateProductDto & UpdateProductDto>, current: string | null = null) {
    const raw = this.resolveSatClave(dto);
    const code = raw?.trim();
    if (!code || code === current) return;
    if (!/^\d{8}$/.test(code)) {
      throw new BadRequestException(`La clave SAT "${code}" debe tener 8 dígitos.`);
    }
    const rows: Array<{ code: string; valid_to: string | null }> = await this.dataSource.query(
      `SELECT code, valid_to FROM sat_product_keys WHERE code = ? LIMIT 1`,
      [code],
    );
    if (!rows.length) {
      throw new BadRequestException(`La clave SAT ${code} no existe en el catálogo del SAT.`);
    }
    if (rows[0].valid_to && new Date(rows[0].valid_to) < new Date()) {
      throw new BadRequestException(`La clave SAT ${code} ya no está vigente en el catálogo del SAT.`);
    }
  }

  private extractAllowedProductFields(dto: Partial<CreateProductDto & UpdateProductDto>) {
    const satClave = this.resolveSatClave(dto);
    return {
      ...(dto.sku !== undefined ? { sku: dto.sku } : {}),
      ...(dto.external_sku !== undefined ? { external_sku: dto.external_sku } : {}),
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.category_id !== undefined ? { category_id: dto.category_id } : {}),
      ...(dto.subcategory_id !== undefined ? { subcategory_id: dto.subcategory_id } : {}),
      ...(dto.item_kind !== undefined ? { item_kind: dto.item_kind } : {}),
      ...(satClave !== undefined ? { sat_clave: satClave?.trim() || null } : {}),
      ...(dto.is_special_order !== undefined ? { is_special_order: !!dto.is_special_order } : {}),
      ...(dto.invoice_description !== undefined
        ? { invoice_description: dto.invoice_description?.trim() || null }
        : {}),
      ...(dto.sells_by_measure !== undefined ? { sells_by_measure: !!dto.sells_by_measure } : {}),
      ...(dto.sells_by_weight !== undefined ? { sells_by_weight: !!dto.sells_by_weight } : {}),
      ...(dto.measure_options !== undefined ? { measure_options: normalizeMeasureOptions(dto.measure_options) } : {}),
      ...(dto.target_margin_percent !== undefined
        ? {
            target_margin_percent:
              dto.target_margin_percent === null ? null : Math.round(Number(dto.target_margin_percent) * 100) / 100,
          }
        : {}),
    };
  }

  async create(dto: CreateProductDto, tenantId: string): Promise<Product> {
    const itemKind = dto.item_kind ?? ProductItemKind.Goods;
    let sku = dto.sku?.trim() || '';
    if (!sku) {
      if (itemKind !== ProductItemKind.Service) {
        throw new BadRequestException('El SKU es obligatorio');
      }
      sku = await this.generateServiceSku(tenantId);
    }

    const existing = await this.productRepository.findOne({
      where: { tenant_id: tenantId, sku },
    });

    if (existing) {
      throw new ConflictException(`Ya existe un producto con SKU "${sku}"`);
    }

    if (dto.external_sku) {
      const existingExternalSku = await this.productRepository.findOne({
        where: { tenant_id: tenantId, external_sku: dto.external_sku },
      });

      if (existingExternalSku) {
        throw new ConflictException(
          `Ya existe un producto con SKU externo "${dto.external_sku}"`,
        );
      }
    }

    await this.assertSatClave(dto);
    await this.assertSizesAllowed(dto, tenantId);

    const baseUomCatalogId = dto.base_uom_catalog_id || dto.base_uom_id;
    if (baseUomCatalogId) {
      await this.uomCatalogService.findOne(baseUomCatalogId, tenantId);
    }

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const product = qr.manager.create(Product, {
        ...this.extractAllowedProductFields({ ...dto, sku, item_kind: itemKind }),
        tenant_id: tenantId,
        is_active: true,
        item_kind: itemKind,
        sku,
      });
      const saved = await qr.manager.save(Product, product);

      let createdUom: ProductUoM | null = null;
      if (baseUomCatalogId) {
        createdUom = qr.manager.create(ProductUoM, {
          product_id: saved.id,
          uom_catalog_id: baseUomCatalogId,
          factor: 1,
          is_base: true,
          parent_uom_id: null,
        });
        createdUom = await qr.manager.save(ProductUoM, createdUom);
      }

      await qr.commitTransaction();

      const response = await this.toResponseWithPhotoUrl(saved);
      if (!createdUom) {
        return response;
      }
      return {
        ...response,
        product_uom_id: createdUom.id,
        base_product_uom_id: createdUom.id,
      } as Product;
    } catch (error) {
      await qr.rollbackTransaction();
      throw error;
    } finally {
      await qr.release();
    }
  }

  /** Lo escrito con las palabras mal escritas corregidas según el catálogo; null si no hay qué corregir. */
  correctSearch(tenantId: string, search: string | null | undefined): Promise<string | null> {
    return findCorrectedProductSearch((sql, params) => this.dataSource.query(sql, params), tenantId, search);
  }

  /** `corrected`: la búsqueda ya se corrigió una vez (evita repetir). */
  async findAll(query: QueryProductDto, tenantId: string, corrected = false): Promise<PaginatedProductDto> {
    let page = Number(query.page) || 1;
    let limit = Number(query.limit) || 10;

    if (page < 1) page = 1;
    if (limit < 1) limit = 1;
    if (limit > 100) limit = 100;

    const skip = (page - 1) * limit;
    const { search, sku, external_sku, name, category_id, subcategory_id, is_active, item_kind, weigh } = query;

    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.subcategory', 'subcategory')
      .where('product.tenant_id = :tenantId', { tenantId });

    if (search?.trim()) {
      applyProductSearchFilter(queryBuilder, search);
    }

    if (sku) {
      queryBuilder.andWhere('product.sku LIKE :sku', { sku: `%${sku}%` });
    }

    if (external_sku) {
      queryBuilder.andWhere('product.external_sku LIKE :externalSku', {
        externalSku: `%${external_sku}%`,
      });
    }

    if (name) {
      queryBuilder.andWhere('product.name LIKE :name', { name: `%${name}%` });
    }

    if (category_id) {
      queryBuilder.andWhere('product.category_id = :categoryId', { categoryId: category_id });
    }

    if (subcategory_id) {
      queryBuilder.andWhere('product.subcategory_id = :subcategoryId', {
        subcategoryId: subcategory_id,
      });
    }

    if (is_active !== undefined) {
      queryBuilder.andWhere('product.is_active = :isActive', { isActive: is_active });
    }

    if (item_kind) {
      queryBuilder.andWhere('product.item_kind = :itemKind', { itemKind: item_kind });
    }

    if (weigh === 'yes') {
      queryBuilder.andWhere('product.sells_by_weight = 1');
    } else if (weigh === 'no') {
      queryBuilder.andWhere('product.sells_by_weight = 0').andWhere(`EXISTS (${WEIGHT_UOM_EXISTS_SQL})`);
    }

    const [data, total] = await queryBuilder
      .orderBy('product.name', 'ASC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();
    if (!total && search?.trim() && !corrected) {
      const fixed = await this.correctSearch(tenantId, search);
      if (fixed) return this.findAll({ ...query, search: fixed }, tenantId, true);
    }
    const dataWithPhotoUrls = await Promise.all(
      data.map((product) => this.toResponseWithPhotoUrl(product)),
    );
    const weightUomIds = await this.productIdsWithWeightUom(data.map((product) => product.id));

    return {
      data: dataWithPhotoUrls.map((product) => ({ ...product, has_weight_uom: weightUomIds.has(product.id) })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /** Productos (de la página) que tienen una unidad de kilo: solo esos se pueden pesar en el POS. */
  private async productIdsWithWeightUom(productIds: string[]): Promise<Set<string>> {
    if (!productIds.length) return new Set();
    const rows: { product_id: string }[] = await this.dataSource.query(
      `SELECT DISTINCT pu.product_id FROM product_uoms pu JOIN uom_catalog u ON u.id = pu.uom_catalog_id
       WHERE pu.product_id IN (?) AND ${WEIGHT_UOM_NAME_SQL}`,
      [productIds],
    );
    return new Set(rows.map((row) => row.product_id));
  }

  /**
   * Detalle del producto. Incluye si ya tiene registros (cotizaciones, ventas/POS, compras,
   * inventario…): con registros el SKU queda bloqueado (`sku_locked`).
   */
  async findOne(id: string, tenantId: string) {
    const product = await this.getByIdOrFail(id, tenantId);
    const [response, usage] = await Promise.all([
      this.toResponseWithPhotoUrl(product),
      this.productUsage.getProductUsage(product.id),
    ]);
    return {
      ...response,
      has_records: usage.total > 0,
      sku_locked: usage.total > 0,
      record_usage: usage.sources,
    };
  }

  async update(id: string, dto: UpdateProductDto, tenantId: string): Promise<Product> {
    const product = await this.getByIdOrFail(id, tenantId);

    // Si se está actualizando el SKU, verificar que no exista
    if (dto.sku !== undefined) dto.sku = dto.sku?.trim();
    if (dto.sku && dto.sku !== product.sku) {
      // PRD-03: con registros (órdenes, inventario, POS…) el SKU ya no cambia.
      const usage = await this.productUsage.getProductUsage(product.id);
      if (usage.total > 0) {
        throw new BadRequestException(
          `No se puede cambiar el SKU: el producto ya tiene registros (${this.productUsage.describe(usage)}). ` +
            ProductService.SKU_LOCKED_HINT,
        );
      }
      const existing = await this.productRepository.findOne({
        where: { tenant_id: tenantId, sku: dto.sku },
      });

      if (existing) {
        throw new ConflictException(`Ya existe un producto con SKU "${dto.sku}"`);
      }
    }

    if (dto.external_sku && dto.external_sku !== product.external_sku) {
      const existingExternalSku = await this.productRepository.findOne({
        where: { tenant_id: tenantId, external_sku: dto.external_sku },
      });

      if (existingExternalSku) {
        throw new ConflictException(
          `Ya existe un producto con SKU externo "${dto.external_sku}"`,
        );
      }
    }

    await this.assertSatClave(dto, product.sat_clave);
    await this.assertSizesAllowed(dto, tenantId);

    // Usar update en lugar de save para forzar la actualización
    await this.productRepository.update(
      { id, tenant_id: tenantId },
      this.extractAllowedProductFields(dto),
    );
    
    // Recargar con relaciones actualizadas
    return await this.findOne(id, tenantId);
  }

  async remove(id: string, tenantId: string): Promise<void> {
    const product = await this.getByIdOrFail(id, tenantId);
    await this.productRepository.remove(product);
  }

  async uploadPhoto(id: string, tenantId: string, file: Express.Multer.File): Promise<Product> {
    const product = await this.getByIdOrFail(id, tenantId);

    if (product.photo) {
      await this.s3Service.deleteFile(product.photo).catch(() => undefined);
    }

    const s3Key = await this.s3Service.uploadEntityFile(
      tenantId,
      'products',
      id,
      'photo',
      file.buffer,
      file.originalname,
      file.mimetype,
    );

    product.photo = s3Key;
    const saved = await this.productRepository.save(product);
    return this.toResponseWithPhotoUrl(saved);
  }

  async findServiceCatalogSummary(
    tenantId: string,
    query: {
      search?: string;
      page?: number;
      limit?: number;
      billing_branch_id?: string;
      fiscal_configuration_id?: string;
      product_ids?: string[];
    },
  ) {
    return this.findCatalogSummary(tenantId, query, ProductItemKind.Service);
  }

  /**
   * Catálogo activo (sin depender de inventario) con UOM base, precios y descuentos.
   * Cotizaciones lo usan para ofrecer mercancía sin stock en la sucursal.
   */
  async findCatalogSummary(
    tenantId: string,
    query: {
      search?: string;
      page?: number;
      limit?: number;
      billing_branch_id?: string;
      fiscal_configuration_id?: string;
      exclude_product_ids?: string[];
      product_ids?: string[];
    },
    itemKind: ProductItemKind,
  ) {
    let page = Number(query.page) || 1;
    let limit = Number(query.limit) || 40;
    if (page < 1) page = 1;
    if (limit < 1) limit = 1;
    if (limit > 100) limit = 100;
    const skip = (page - 1) * limit;

    const qb = this.productRepository
      .createQueryBuilder('product')
      .where('product.tenant_id = :tenantId', { tenantId })
      .andWhere('product.is_active = :isActive', { isActive: true })
      .andWhere('product.item_kind = :itemKind', { itemKind });
    if (query.product_ids) {
      qb.andWhere('product.id IN (:...onlyIds)', { onlyIds: query.product_ids });
    }
    if (query.exclude_product_ids?.length) {
      qb.andWhere('product.id NOT IN (:...excludeIds)', { excludeIds: query.exclude_product_ids });
    }

    applyProductSearchFilter(qb, query.search);
    const ranked = applyProductSearchOrder(qb, query.search, false);
    if (!ranked) {
      qb.orderBy('product.name', 'ASC');
    }

    const [products, total] = await qb.skip(skip).take(limit).getManyAndCount();
    const productIds = products.map((product) => product.id);
    const [baseUoms, prices, discounts] = await Promise.all([
      this.loadBaseUoms(productIds),
      this.loadActivePrices(
        tenantId,
        productIds,
        query.fiscal_configuration_id ?? null,
        query.billing_branch_id ?? null,
      ),
      this.loadActiveDiscounts(productIds),
    ]);

    const data = products.map((product) => {
      const baseUom = baseUoms.get(product.id);
      const productUomId = baseUom?.id ?? '';
      const uomCatalogId = baseUom?.uom_catalog_id ?? '';
      // Solo los precios de la unidad base: el de kilo no vale para la pieza.
      const pricingOptions = (prices.get(product.id) ?? []).filter((option) => option.product_uom_id === productUomId);
      const suggested = pricingOptions[0] ?? null;
      const applicableDiscounts = (discounts.get(product.id) ?? [])
        .filter((discount) => productUomId && isProductDiscountApplicable(discount, productUomId))
        .map(mapApplicableProductDiscount);

      return {
        product_id: product.id,
        product_name: product.name,
        product_sku: product.sku,
        product_description: product.description ?? null,
        sat_clave: product.sat_clave ?? null,
        product_photo: product.photo,
        item_kind: itemKind,
        uom_id: uomCatalogId,
        uom_name: baseUom?.uom?.name ?? '',
        warehouse_ids: [] as string[],
        warehouse_names: [] as string[],
        suggested_unit_price: suggested?.price ?? null,
        suggested_iva_percentage: suggested?.iva_percentage ?? null,
        suggested_ieps_percentage: suggested?.ieps_percentage ?? null,
        pricing_options: pricingOptions,
        product_uom_id: productUomId,
        has_applicable_discounts: applicableDiscounts.length > 0,
        applicable_discounts: applicableDiscounts,
        total_available_quantity: itemKind === ProductItemKind.Goods ? '0' : null,
        total_initial_quantity: itemKind === ProductItemKind.Goods ? '0' : null,
        total_batches: 0,
        measure_totals: [],
        batches: [],
      };
    });

    return {
      billing_branch_id: query.billing_branch_id ?? null,
      fiscal_configuration_id: query.fiscal_configuration_id ?? null,
      warehouses: [],
      applied_warehouse_id: null,
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 0,
    };
  }

  private async generateServiceSku(tenantId: string): Promise<string> {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const sku = `SRV-${Date.now().toString(36).toUpperCase()}${attempt}`;
      const existing = await this.productRepository.findOne({
        where: { tenant_id: tenantId, sku },
      });
      if (!existing) {
        return sku;
      }
    }
    return `SRV-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  }

  private async loadBaseUoms(productIds: string[]): Promise<Map<string, ProductUoM>> {
    const map = new Map<string, ProductUoM>();
    if (productIds.length === 0) {
      return map;
    }
    const uoms = await this.productUomRepository
      .createQueryBuilder('pu')
      .leftJoinAndSelect('pu.uom', 'uom')
      .where('pu.product_id IN (:...productIds)', { productIds })
      .andWhere('pu.is_base = :isBase', { isBase: true })
      .getMany();
    for (const row of uoms) {
      map.set(row.product_id, row);
    }
    return map;
  }

  /** Unidades en que se vende cada producto (todas las asignadas), cada una con sus precios. */
  async loadSaleUoms(
    tenantId: string,
    productIds: string[],
    fiscalConfigurationId: string | null = null,
    billingBranchId: string | null = null,
  ): Promise<Map<string, SaleUom[]>> {
    const result = new Map<string, SaleUom[]>();
    if (!productIds.length) return result;
    const [units, prices] = await Promise.all([
      this.productUomRepository
        .createQueryBuilder('pu')
        .innerJoinAndSelect('pu.uom', 'uom')
        .where('pu.product_id IN (:...productIds)', { productIds })
        .getMany(),
      this.loadActivePrices(tenantId, productIds, fiscalConfigurationId, billingBranchId),
    ]);
    for (const productId of productIds) {
      const own = units
        .filter((unit) => unit.product_id === productId)
        .map((unit) => ({
          id: unit.id,
          uom_catalog_id: unit.uom_catalog_id,
          uom_name: unit.uom?.name ?? '',
          factor: unit.factor,
          is_base: unit.is_base,
        }));
      result.set(productId, buildSaleUoms(own, prices.get(productId) ?? []));
    }
    return result;
  }

  /** Solo listas sin razón social o sucursal (todas) o de las indicadas; la de la sucursal va primero. */
  private async loadActivePrices(
    tenantId: string,
    productIds: string[],
    fiscalConfigurationId: string | null = null,
    billingBranchId: string | null = null,
  ) {
    const map = new Map<
      string,
      Array<{
        product_uom_id: string;
        price_list_id: string;
        price_list_name: string;
        list_number: number | null;
        price: string;
        iva_percentage: string;
        ieps_percentage: string;
        total: string;
        price_currency: SalePriceCurrency;
        original_price: string | null;
        exchange_rate: string | null;
      }>
    >();
    if (productIds.length === 0) {
      return map;
    }
    const prices = await this.productPriceRepository
      .createQueryBuilder('pp')
      .leftJoinAndSelect('pp.price_list', 'price_list')
      .where('pp.product_id IN (:...productIds)', { productIds })
      .andWhere('price_list.is_active = :isActive', { isActive: true })
      .andWhere(
        fiscalConfigurationId
          ? '(price_list.fiscal_configuration_id IS NULL OR price_list.fiscal_configuration_id = :priceFiscalId)'
          : '1 = 1',
        fiscalConfigurationId ? { priceFiscalId: fiscalConfigurationId } : {},
      )
      .andWhere(
        billingBranchId
          ? '(price_list.billing_branch_id IS NULL OR price_list.billing_branch_id = :priceBranchId)'
          : '1 = 1',
        billingBranchId ? { priceBranchId: billingBranchId } : {},
      )
      .orderBy('price_list.created_at', 'ASC')
      .addOrderBy('pp.created_at', 'ASC')
      .getMany();
    prices.sort((a, b) => comparePriceLists(a.price_list, b.price_list));
    if (billingBranchId) {
      prices.sort(
        (a, b) =>
          Number(a.price_list?.billing_branch_id !== billingBranchId) -
          Number(b.price_list?.billing_branch_id !== billingBranchId),
      );
    }

    // Precio en USD: se vende en pesos con el T.C. del día. Sin T.C. no se ofrece.
    const usdRate = hasUsdSalePrice(prices)
      ? await loadUsdSaleRate(this.productPriceRepository.manager, tenantId)
      : null;

    for (const price of prices) {
      const converted = toMxnSalePrice(price, usdRate);
      if (!converted) continue;
      const options = map.get(price.product_id) || [];
      options.push({
        product_uom_id: price.product_uom_id,
        price_list_id: price.price_list_id,
        price_list_name: price.price_list?.name ?? 'N/A',
        list_number: price.price_list?.list_number ?? null,
        price: converted.price.toFixed(2),
        iva_percentage: Number(price.iva_percentage ?? 0).toFixed(2),
        ieps_percentage: Number(price.ieps_percentage ?? 0).toFixed(2),
        total: converted.total.toFixed(2),
        price_currency: converted.currency,
        original_price: converted.original_price != null ? String(converted.original_price) : null,
        exchange_rate: converted.exchange_rate != null ? converted.exchange_rate.toFixed(4) : null,
      });
      map.set(price.product_id, options);
    }
    return map;
  }

  private async loadActiveDiscounts(productIds: string[]): Promise<Map<string, ProductDiscount[]>> {
    const map = new Map<string, ProductDiscount[]>();
    if (productIds.length === 0) {
      return map;
    }
    const discounts = await this.productDiscountRepository
      .createQueryBuilder('discount')
      .where('discount.product_id IN (:...productIds)', { productIds })
      .andWhere('discount.is_active = :isActive', { isActive: true })
      .orderBy('discount.created_at', 'ASC')
      .getMany();
    for (const discount of discounts) {
      const current = map.get(discount.product_id) ?? [];
      current.push(discount);
      map.set(discount.product_id, current);
    }
    return map;
  }

  private async getByIdOrFail(id: string, tenantId: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id, tenant_id: tenantId },
      relations: ['category', 'subcategory'],
    });

    if (!product) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }

    return product;
  }

  private async toResponseWithPhotoUrl(product: Product): Promise<Product> {
    let photo = product.photo;
    if (photo) {
      photo = await this.s3Service
        .getSignedUrl(photo, 900)
        .catch(() => product.photo);
    }

    return {
      ...product,
      photo,
      sat_code: product.sat_clave ?? null,
    } as Product;
  }
}
