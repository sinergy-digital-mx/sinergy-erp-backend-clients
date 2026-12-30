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
var ProductService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductService = void 0;
const price_list_order_util_1 = require("./utils/price-list-order.util");
const common_1 = require("@nestjs/common");
const tenant_submodule_util_1 = require("../rbac/utils/tenant-submodule.util");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const product_entity_1 = require("../../entities/products/product.entity");
const product_uom_entity_1 = require("../../entities/products/product-uom.entity");
const product_price_entity_1 = require("../../entities/products/product-price.entity");
const product_discount_entity_1 = require("../../entities/products/product-discount.entity");
const product_item_kind_enum_1 = require("../../entities/products/product-item-kind.enum");
const s3_service_1 = require("../../common/services/s3.service");
const uom_catalog_service_1 = require("../uom-catalog/uom-catalog.service");
const product_search_rank_util_1 = require("../inventory/utils/product-search-rank.util");
const product_search_correction_util_1 = require("./utils/product-search-correction.util");
const product_usage_service_1 = require("./services/product-usage.service");
const sale_uoms_util_1 = require("./utils/sale-uoms.util");
const product_discount_util_1 = require("./utils/product-discount.util");
const sale_price_currency_util_1 = require("./utils/sale-price-currency.util");
function normalizeMeasureOptions(values) {
    const unique = new Set();
    for (const value of values ?? []) {
        const n = Math.round(Number(value) * 1000) / 1000;
        if (Number.isFinite(n) && n > 0)
            unique.add(n);
    }
    return [...unique].sort((a, b) => a - b);
}
const WEIGHT_UOM_NAME_SQL = `LOWER(TRIM(u.name)) IN ('kg', 'kgs', 'kilo', 'kilos', 'kilogramo', 'kilogramos')`;
const WEIGHT_UOM_EXISTS_SQL = `SELECT 1 FROM product_uoms pu JOIN uom_catalog u ON u.id = pu.uom_catalog_id
  WHERE pu.product_id = product.id AND ${WEIGHT_UOM_NAME_SQL}`;
let ProductService = class ProductService {
    static { ProductService_1 = this; }
    productRepository;
    productUomRepository;
    productPriceRepository;
    productDiscountRepository;
    uomCatalogService;
    dataSource;
    s3Service;
    productUsage;
    constructor(productRepository, productUomRepository, productPriceRepository, productDiscountRepository, uomCatalogService, dataSource, s3Service, productUsage) {
        this.productRepository = productRepository;
        this.productUomRepository = productUomRepository;
        this.productPriceRepository = productPriceRepository;
        this.productDiscountRepository = productDiscountRepository;
        this.uomCatalogService = uomCatalogService;
        this.dataSource = dataSource;
        this.s3Service = s3Service;
        this.productUsage = productUsage;
    }
    static SKU_LOCKED_HINT = 'Desactiva este producto y crea uno nuevo con los mismos datos y otro SKU (botón "Duplicar con otro SKU").';
    resolveSatClave(dto) {
        if (dto.sat_clave !== undefined)
            return dto.sat_clave;
        if (dto.sat_code !== undefined)
            return dto.sat_code;
        return undefined;
    }
    async assertSizesAllowed(dto, tenantId) {
        if (dto.sells_by_measure !== true)
            return;
        const enabled = await (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.dataSource.query(sql, params), tenantId, tenant_submodule_util_1.PRODUCT_SIZES_SUBMODULE);
        if (!enabled) {
            throw new common_1.BadRequestException('La venta por tamaño no está activa para tu organización.');
        }
    }
    async assertSatClave(dto, current = null) {
        const raw = this.resolveSatClave(dto);
        const code = raw?.trim();
        if (!code || code === current)
            return;
        if (!/^\d{8}$/.test(code)) {
            throw new common_1.BadRequestException(`La clave SAT "${code}" debe tener 8 dígitos.`);
        }
        const rows = await this.dataSource.query(`SELECT code, valid_to FROM sat_product_keys WHERE code = ? LIMIT 1`, [code]);
        if (!rows.length) {
            throw new common_1.BadRequestException(`La clave SAT ${code} no existe en el catálogo del SAT.`);
        }
        if (rows[0].valid_to && new Date(rows[0].valid_to) < new Date()) {
            throw new common_1.BadRequestException(`La clave SAT ${code} ya no está vigente en el catálogo del SAT.`);
        }
    }
    extractAllowedProductFields(dto) {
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
                    target_margin_percent: dto.target_margin_percent === null ? null : Math.round(Number(dto.target_margin_percent) * 100) / 100,
                }
                : {}),
        };
    }
    async create(dto, tenantId) {
        const itemKind = dto.item_kind ?? product_item_kind_enum_1.ProductItemKind.Goods;
        let sku = dto.sku?.trim() || '';
        if (!sku) {
            if (itemKind !== product_item_kind_enum_1.ProductItemKind.Service) {
                throw new common_1.BadRequestException('El SKU es obligatorio');
            }
            sku = await this.generateServiceSku(tenantId);
        }
        const existing = await this.productRepository.findOne({
            where: { tenant_id: tenantId, sku },
        });
        if (existing) {
            throw new common_1.ConflictException(`Ya existe un producto con SKU "${sku}"`);
        }
        if (dto.external_sku) {
            const existingExternalSku = await this.productRepository.findOne({
                where: { tenant_id: tenantId, external_sku: dto.external_sku },
            });
            if (existingExternalSku) {
                throw new common_1.ConflictException(`Ya existe un producto con SKU externo "${dto.external_sku}"`);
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
            const product = qr.manager.create(product_entity_1.Product, {
                ...this.extractAllowedProductFields({ ...dto, sku, item_kind: itemKind }),
                tenant_id: tenantId,
                is_active: true,
                item_kind: itemKind,
                sku,
            });
            const saved = await qr.manager.save(product_entity_1.Product, product);
            let createdUom = null;
            if (baseUomCatalogId) {
                createdUom = qr.manager.create(product_uom_entity_1.ProductUoM, {
                    product_id: saved.id,
                    uom_catalog_id: baseUomCatalogId,
                    factor: 1,
                    is_base: true,
                    parent_uom_id: null,
                });
                createdUom = await qr.manager.save(product_uom_entity_1.ProductUoM, createdUom);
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
            };
        }
        catch (error) {
            await qr.rollbackTransaction();
            throw error;
        }
        finally {
            await qr.release();
        }
    }
    correctSearch(tenantId, search) {
        return (0, product_search_correction_util_1.findCorrectedProductSearch)((sql, params) => this.dataSource.query(sql, params), tenantId, search);
    }
    async findAll(query, tenantId, corrected = false) {
        let page = Number(query.page) || 1;
        let limit = Number(query.limit) || 10;
        if (page < 1)
            page = 1;
        if (limit < 1)
            limit = 1;
        if (limit > 100)
            limit = 100;
        const skip = (page - 1) * limit;
        const { search, sku, external_sku, name, category_id, subcategory_id, is_active, item_kind, weigh } = query;
        const queryBuilder = this.productRepository
            .createQueryBuilder('product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('product.subcategory', 'subcategory')
            .where('product.tenant_id = :tenantId', { tenantId });
        if (search?.trim()) {
            (0, product_search_rank_util_1.applyProductSearchFilter)(queryBuilder, search);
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
        }
        else if (weigh === 'no') {
            queryBuilder.andWhere('product.sells_by_weight = 0').andWhere(`EXISTS (${WEIGHT_UOM_EXISTS_SQL})`);
        }
        const [data, total] = await queryBuilder
            .orderBy('product.name', 'ASC')
            .skip(skip)
            .take(limit)
            .getManyAndCount();
        if (!total && search?.trim() && !corrected) {
            const fixed = await this.correctSearch(tenantId, search);
            if (fixed)
                return this.findAll({ ...query, search: fixed }, tenantId, true);
        }
        const dataWithPhotoUrls = await Promise.all(data.map((product) => this.toResponseWithPhotoUrl(product)));
        const weightUomIds = await this.productIdsWithWeightUom(data.map((product) => product.id));
        return {
            data: dataWithPhotoUrls.map((product) => ({ ...product, has_weight_uom: weightUomIds.has(product.id) })),
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }
    async productIdsWithWeightUom(productIds) {
        if (!productIds.length)
            return new Set();
        const rows = await this.dataSource.query(`SELECT DISTINCT pu.product_id FROM product_uoms pu JOIN uom_catalog u ON u.id = pu.uom_catalog_id
       WHERE pu.product_id IN (?) AND ${WEIGHT_UOM_NAME_SQL}`, [productIds]);
        return new Set(rows.map((row) => row.product_id));
    }
    async findOne(id, tenantId) {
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
    async update(id, dto, tenantId) {
        const product = await this.getByIdOrFail(id, tenantId);
        if (dto.sku !== undefined)
            dto.sku = dto.sku?.trim();
        if (dto.sku && dto.sku !== product.sku) {
            const usage = await this.productUsage.getProductUsage(product.id);
            if (usage.total > 0) {
                throw new common_1.BadRequestException(`No se puede cambiar el SKU: el producto ya tiene registros (${this.productUsage.describe(usage)}). ` +
                    ProductService_1.SKU_LOCKED_HINT);
            }
            const existing = await this.productRepository.findOne({
                where: { tenant_id: tenantId, sku: dto.sku },
            });
            if (existing) {
                throw new common_1.ConflictException(`Ya existe un producto con SKU "${dto.sku}"`);
            }
        }
        if (dto.external_sku && dto.external_sku !== product.external_sku) {
            const existingExternalSku = await this.productRepository.findOne({
                where: { tenant_id: tenantId, external_sku: dto.external_sku },
            });
            if (existingExternalSku) {
                throw new common_1.ConflictException(`Ya existe un producto con SKU externo "${dto.external_sku}"`);
            }
        }
        await this.assertSatClave(dto, product.sat_clave);
        await this.assertSizesAllowed(dto, tenantId);
        await this.productRepository.update({ id, tenant_id: tenantId }, this.extractAllowedProductFields(dto));
        return await this.findOne(id, tenantId);
    }
    async remove(id, tenantId) {
        const product = await this.getByIdOrFail(id, tenantId);
        await this.productRepository.remove(product);
    }
    async uploadPhoto(id, tenantId, file) {
        const product = await this.getByIdOrFail(id, tenantId);
        if (product.photo) {
            await this.s3Service.deleteFile(product.photo).catch(() => undefined);
        }
        const s3Key = await this.s3Service.uploadEntityFile(tenantId, 'products', id, 'photo', file.buffer, file.originalname, file.mimetype);
        product.photo = s3Key;
        const saved = await this.productRepository.save(product);
        return this.toResponseWithPhotoUrl(saved);
    }
    async findServiceCatalogSummary(tenantId, query) {
        return this.findCatalogSummary(tenantId, query, product_item_kind_enum_1.ProductItemKind.Service);
    }
    async findCatalogSummary(tenantId, query, itemKind) {
        let page = Number(query.page) || 1;
        let limit = Number(query.limit) || 40;
        if (page < 1)
            page = 1;
        if (limit < 1)
            limit = 1;
        if (limit > 100)
            limit = 100;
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
        (0, product_search_rank_util_1.applyProductSearchFilter)(qb, query.search);
        const ranked = (0, product_search_rank_util_1.applyProductSearchOrder)(qb, query.search, false);
        if (!ranked) {
            qb.orderBy('product.name', 'ASC');
        }
        const [products, total] = await qb.skip(skip).take(limit).getManyAndCount();
        const productIds = products.map((product) => product.id);
        const [baseUoms, prices, discounts] = await Promise.all([
            this.loadBaseUoms(productIds),
            this.loadActivePrices(tenantId, productIds, query.fiscal_configuration_id ?? null, query.billing_branch_id ?? null),
            this.loadActiveDiscounts(productIds),
        ]);
        const data = products.map((product) => {
            const baseUom = baseUoms.get(product.id);
            const productUomId = baseUom?.id ?? '';
            const uomCatalogId = baseUom?.uom_catalog_id ?? '';
            const pricingOptions = (prices.get(product.id) ?? []).filter((option) => option.product_uom_id === productUomId);
            const suggested = pricingOptions[0] ?? null;
            const applicableDiscounts = (discounts.get(product.id) ?? [])
                .filter((discount) => productUomId && (0, product_discount_util_1.isProductDiscountApplicable)(discount, productUomId))
                .map(product_discount_util_1.mapApplicableProductDiscount);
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
                warehouse_ids: [],
                warehouse_names: [],
                suggested_unit_price: suggested?.price ?? null,
                suggested_iva_percentage: suggested?.iva_percentage ?? null,
                suggested_ieps_percentage: suggested?.ieps_percentage ?? null,
                pricing_options: pricingOptions,
                product_uom_id: productUomId,
                has_applicable_discounts: applicableDiscounts.length > 0,
                applicable_discounts: applicableDiscounts,
                total_available_quantity: itemKind === product_item_kind_enum_1.ProductItemKind.Goods ? '0' : null,
                total_initial_quantity: itemKind === product_item_kind_enum_1.ProductItemKind.Goods ? '0' : null,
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
    async generateServiceSku(tenantId) {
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
    async loadBaseUoms(productIds) {
        const map = new Map();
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
    async loadSaleUoms(tenantId, productIds, fiscalConfigurationId = null, billingBranchId = null) {
        const result = new Map();
        if (!productIds.length)
            return result;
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
            result.set(productId, (0, sale_uoms_util_1.buildSaleUoms)(own, prices.get(productId) ?? []));
        }
        return result;
    }
    async loadActivePrices(tenantId, productIds, fiscalConfigurationId = null, billingBranchId = null) {
        const map = new Map();
        if (productIds.length === 0) {
            return map;
        }
        const prices = await this.productPriceRepository
            .createQueryBuilder('pp')
            .leftJoinAndSelect('pp.price_list', 'price_list')
            .where('pp.product_id IN (:...productIds)', { productIds })
            .andWhere('price_list.is_active = :isActive', { isActive: true })
            .andWhere(fiscalConfigurationId
            ? '(price_list.fiscal_configuration_id IS NULL OR price_list.fiscal_configuration_id = :priceFiscalId)'
            : '1 = 1', fiscalConfigurationId ? { priceFiscalId: fiscalConfigurationId } : {})
            .andWhere(billingBranchId
            ? '(price_list.billing_branch_id IS NULL OR price_list.billing_branch_id = :priceBranchId)'
            : '1 = 1', billingBranchId ? { priceBranchId: billingBranchId } : {})
            .orderBy('price_list.created_at', 'ASC')
            .addOrderBy('pp.created_at', 'ASC')
            .getMany();
        prices.sort((a, b) => (0, price_list_order_util_1.comparePriceLists)(a.price_list, b.price_list));
        if (billingBranchId) {
            prices.sort((a, b) => Number(a.price_list?.billing_branch_id !== billingBranchId) -
                Number(b.price_list?.billing_branch_id !== billingBranchId));
        }
        const usdRate = (0, sale_price_currency_util_1.hasUsdSalePrice)(prices)
            ? await (0, sale_price_currency_util_1.loadUsdSaleRate)(this.productPriceRepository.manager, tenantId)
            : null;
        for (const price of prices) {
            const converted = (0, sale_price_currency_util_1.toMxnSalePrice)(price, usdRate);
            if (!converted)
                continue;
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
    async loadActiveDiscounts(productIds) {
        const map = new Map();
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
    async getByIdOrFail(id, tenantId) {
        const product = await this.productRepository.findOne({
            where: { id, tenant_id: tenantId },
            relations: ['category', 'subcategory'],
        });
        if (!product) {
            throw new common_1.NotFoundException(`Producto con ID ${id} no encontrado`);
        }
        return product;
    }
    async toResponseWithPhotoUrl(product) {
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
        };
    }
};
exports.ProductService = ProductService;
exports.ProductService = ProductService = ProductService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(1, (0, typeorm_1.InjectRepository)(product_uom_entity_1.ProductUoM)),
    __param(2, (0, typeorm_1.InjectRepository)(product_price_entity_1.ProductPrice)),
    __param(3, (0, typeorm_1.InjectRepository)(product_discount_entity_1.ProductDiscount)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        uom_catalog_service_1.UoMCatalogService,
        typeorm_2.DataSource,
        s3_service_1.S3Service,
        product_usage_service_1.ProductUsageService])
], ProductService);
//# sourceMappingURL=product.service.js.map