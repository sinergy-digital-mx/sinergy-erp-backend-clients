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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductUoMService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const product_uom_entity_1 = require("../../entities/products/product-uom.entity");
const product_entity_1 = require("../../entities/products/product.entity");
const product_discount_entity_1 = require("../../entities/products/product-discount.entity");
const uom_catalog_entity_1 = require("../../entities/uom-catalog/uom-catalog.entity");
const uom_catalog_service_1 = require("../uom-catalog/uom-catalog.service");
const product_usage_service_1 = require("./services/product-usage.service");
let ProductUoMService = class ProductUoMService {
    productUoMRepository;
    productRepository;
    uomCatalogService;
    productUsage;
    dataSource;
    constructor(productUoMRepository, productRepository, uomCatalogService, productUsage, dataSource) {
        this.productUoMRepository = productUoMRepository;
        this.productRepository = productRepository;
        this.uomCatalogService = uomCatalogService;
        this.productUsage = productUsage;
        this.dataSource = dataSource;
    }
    async create(productId, dto, tenantId) {
        await this.requireProduct(productId, tenantId);
        await this.uomCatalogService.findOne(dto.uom_catalog_id, tenantId);
        const existing = await this.productUoMRepository.findOne({
            where: { product_id: productId, uom_catalog_id: dto.uom_catalog_id },
        });
        if (existing) {
            throw new common_1.ConflictException('Esta unidad ya está asignada a este producto');
        }
        const existingBase = await this.productUoMRepository.findOne({
            where: { product_id: productId, is_base: true },
        });
        if (dto.is_base && existingBase) {
            throw new common_1.ConflictException('Ya existe una unidad base para este producto');
        }
        const isBase = dto.is_base || !existingBase;
        const parentUomCatalogId = isBase
            ? null
            : await this.resolveParentUomCatalogId(productId, dto.parent_uom_id, dto.uom_catalog_id, tenantId);
        const productUoM = this.productUoMRepository.create({
            uom_catalog_id: dto.uom_catalog_id,
            factor: isBase ? 1 : dto.factor,
            is_base: isBase,
            parent_uom_id: parentUomCatalogId,
            product_id: productId,
        });
        return await this.productUoMRepository.save(productUoM);
    }
    async findCatalogForProduct(productId, query, tenantId) {
        await this.requireProduct(productId, tenantId);
        return this.uomCatalogService.findAll(query, tenantId);
    }
    async findAll(productId, tenantId) {
        await this.requireProduct(productId, tenantId);
        return await this.productUoMRepository.find({
            where: { product_id: productId },
            relations: ['uom', 'parent_uom'],
            order: { is_base: 'DESC', created_at: 'ASC' },
        });
    }
    async findOne(id, productId, tenantId) {
        await this.requireProduct(productId, tenantId);
        const productUoM = await this.productUoMRepository.findOne({
            where: { id, product_id: productId },
            relations: ['uom', 'parent_uom'],
        });
        if (!productUoM) {
            throw new common_1.NotFoundException('Esa unidad ya no está asignada a este producto. Recarga la pestaña Unidades.');
        }
        return productUoM;
    }
    async update(id, productId, dto, tenantId) {
        const current = await this.findOne(id, productId, tenantId);
        const rows = await this.productUoMRepository.find({ where: { product_id: productId } });
        const items = rows.map((row) => {
            const base = { id: row.id, uom_catalog_id: row.uom_catalog_id, factor: row.factor, is_base: row.is_base, parent_uom_id: row.parent_uom_id };
            if (row.id !== current.id) {
                return dto.is_base ? { ...base, is_base: false } : base;
            }
            return {
                ...base,
                ...(dto.uom_catalog_id !== undefined ? { uom_catalog_id: dto.uom_catalog_id } : {}),
                ...(dto.factor !== undefined ? { factor: dto.factor } : {}),
                ...(dto.is_base !== undefined ? { is_base: dto.is_base } : {}),
                ...(dto.parent_uom_id !== undefined ? { parent_uom_id: dto.parent_uom_id } : {}),
            };
        });
        await this.sync(productId, { uoms: items }, tenantId);
        return this.findOne(id, productId, tenantId);
    }
    async sync(productId, dto, tenantId) {
        await this.requireProduct(productId, tenantId);
        const items = dto.uoms.map((item) => ({
            ...item,
            id: item.id?.trim() || null,
            factor: item.is_base ? 1 : Number(item.factor),
        }));
        const bases = items.filter((item) => item.is_base);
        if (bases.length !== 1) {
            throw new common_1.BadRequestException('Marca exactamente una unidad como base.');
        }
        const catalogIds = items.map((item) => item.uom_catalog_id);
        if (new Set(catalogIds).size !== catalogIds.length) {
            throw new common_1.BadRequestException('Hay una unidad repetida. Cada unidad se asigna una sola vez al producto.');
        }
        const catalogs = await this.dataSource.getRepository(uom_catalog_entity_1.UoMCatalog).find({
            where: { id: (0, typeorm_2.In)(catalogIds), tenant_id: tenantId },
        });
        const catalogNames = new Map(catalogs.map((catalog) => [catalog.id, catalog.name]));
        const missing = catalogIds.find((id) => !catalogNames.has(id));
        if (missing) {
            throw new common_1.BadRequestException('Una de las unidades elegidas ya no existe en el catálogo de unidades.');
        }
        await this.dataSource.transaction(async (manager) => {
            const existing = await manager.find(product_uom_entity_1.ProductUoM, {
                where: { product_id: productId },
                lock: { mode: 'pessimistic_write' },
            });
            const byId = new Map(existing.map((row) => [row.id, row]));
            const unknown = items.find((item) => item.id && !byId.has(item.id));
            if (unknown) {
                throw new common_1.BadRequestException('Una de las unidades ya no está asignada a este producto. Recarga la pestaña Unidades.');
            }
            const sentIds = new Set(items.filter((item) => item.id).map((item) => item.id));
            for (const row of existing) {
                if (sentIds.has(row.id))
                    continue;
                if (catalogIds.includes(row.uom_catalog_id)) {
                    throw new common_1.ConflictException(`${catalogNames.get(row.uom_catalog_id) ?? 'Esa unidad'} ya está asignada a este producto.`);
                }
                if (row.is_base) {
                    throw new common_1.BadRequestException('Incluye la unidad base actual al guardar las unidades.');
                }
            }
            const currentBase = existing.find((row) => row.is_base) ?? null;
            for (const item of items) {
                if (!item.id)
                    continue;
                const row = byId.get(item.id);
                const changesMeaning = row.uom_catalog_id !== item.uom_catalog_id || Number(row.factor) !== Number(item.factor);
                if (!changesMeaning)
                    continue;
                const usage = await this.productUsage.getProductUomUsage(row, manager);
                if (usage.total > 0) {
                    const name = catalogNames.get(row.uom_catalog_id) ?? (await this.catalogName(manager, row.uom_catalog_id));
                    throw new common_1.BadRequestException(`No se puede cambiar la unidad o el factor de "${name}": ya se usa en ${this.productUsage.describe(usage)}. ` +
                        'Agrega una unidad nueva con el factor correcto.');
                }
            }
            const nextBase = bases[0];
            if (currentBase && nextBase.id !== currentBase.id) {
                const usage = await this.productUsage.getProductUomUsage(currentBase, manager);
                if (usage.total > 0) {
                    const name = await this.catalogName(manager, currentBase.uom_catalog_id);
                    throw new common_1.BadRequestException(`No se puede cambiar la unidad base: "${name}" ya se usa en ${this.productUsage.describe(usage)}.`);
                }
            }
            const savedIdsByCatalog = new Map();
            for (const item of items) {
                if (item.id) {
                    await manager.update(product_uom_entity_1.ProductUoM, { id: item.id, product_id: productId }, { uom_catalog_id: item.uom_catalog_id, factor: item.factor, is_base: item.is_base });
                    savedIdsByCatalog.set(item.uom_catalog_id, item.id);
                }
                else {
                    const created = await manager.save(product_uom_entity_1.ProductUoM, manager.create(product_uom_entity_1.ProductUoM, {
                        product_id: productId,
                        uom_catalog_id: item.uom_catalog_id,
                        factor: item.factor,
                        is_base: item.is_base,
                        parent_uom_id: null,
                    }));
                    savedIdsByCatalog.set(item.uom_catalog_id, created.id);
                }
            }
            for (const item of items) {
                const parentCatalogId = item.is_base
                    ? null
                    : this.resolveParentInSync(item.parent_uom_id, item.uom_catalog_id, byId, catalogIds);
                await manager.update(product_uom_entity_1.ProductUoM, { id: savedIdsByCatalog.get(item.uom_catalog_id), product_id: productId }, { parent_uom_id: parentCatalogId });
            }
        });
        return this.findAll(productId, tenantId);
    }
    async remove(id, productId, tenantId) {
        const productUoM = await this.findOne(id, productId, tenantId);
        const name = productUoM.uom?.name ?? 'Esta unidad';
        if (productUoM.is_base) {
            throw new common_1.BadRequestException(`No se puede eliminar "${name}" porque es la unidad base. Marca otra unidad como base primero.`);
        }
        await this.dataSource.transaction(async (manager) => {
            const usage = await this.productUsage.getProductUomUsage(productUoM, manager);
            if (usage.total > 0) {
                throw new common_1.BadRequestException(`No se puede eliminar "${name}": ya se usa en ${this.productUsage.describe(usage)}.`);
            }
            await manager.delete(product_discount_entity_1.ProductDiscount, { product_id: productId, product_uom_id: id });
            await manager.query(`DELETE i FROM price_list_version_items i
         INNER JOIN price_list_versions v ON v.id = i.version_id
         WHERE i.product_uom_id = ? AND v.status = 'draft'`, [id]);
            await manager.update(product_uom_entity_1.ProductUoM, { product_id: productId, parent_uom_id: productUoM.uom_catalog_id }, { parent_uom_id: null });
            await manager.delete(product_uom_entity_1.ProductUoM, { id, product_id: productId });
        });
    }
    async requireProduct(productId, tenantId) {
        const product = await this.productRepository.findOne({
            where: { id: productId, tenant_id: tenantId },
        });
        if (!product) {
            throw new common_1.NotFoundException(`Producto con ID ${productId} no encontrado`);
        }
        return product;
    }
    async catalogName(manager, catalogId) {
        const catalog = await manager.findOne(uom_catalog_entity_1.UoMCatalog, { where: { id: catalogId } });
        return catalog?.name ?? 'la unidad';
    }
    resolveParentInSync(parentUomId, childCatalogId, existingById, catalogIds) {
        const raw = parentUomId?.trim();
        if (!raw)
            return null;
        const parentCatalogId = existingById.get(raw)?.uom_catalog_id ?? raw;
        if (parentCatalogId === childCatalogId) {
            throw new common_1.BadRequestException('Una unidad no puede ser padre de sí misma.');
        }
        if (!catalogIds.includes(parentCatalogId)) {
            throw new common_1.BadRequestException('La unidad padre debe ser otra unidad de este mismo producto.');
        }
        return parentCatalogId;
    }
    async resolveParentUomCatalogId(productId, parentUomId, childUomCatalogId, tenantId) {
        if (parentUomId === undefined || parentUomId === null || parentUomId === '') {
            return null;
        }
        const parentAsProductUom = await this.productUoMRepository.findOne({
            where: { id: parentUomId, product_id: productId },
        });
        if (parentAsProductUom) {
            if (parentAsProductUom.uom_catalog_id === childUomCatalogId) {
                throw new common_1.BadRequestException('Una unidad no puede ser padre de sí misma');
            }
            return parentAsProductUom.uom_catalog_id;
        }
        try {
            await this.uomCatalogService.findOne(parentUomId, tenantId);
        }
        catch {
            throw new common_1.BadRequestException('La unidad padre debe ser otra unidad de este mismo producto.');
        }
        if (parentUomId === childUomCatalogId) {
            throw new common_1.BadRequestException('Una unidad no puede ser padre de sí misma');
        }
        return parentUomId;
    }
};
exports.ProductUoMService = ProductUoMService;
exports.ProductUoMService = ProductUoMService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(product_uom_entity_1.ProductUoM)),
    __param(1, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        uom_catalog_service_1.UoMCatalogService,
        product_usage_service_1.ProductUsageService,
        typeorm_2.DataSource])
], ProductUoMService);
//# sourceMappingURL=product-uom.service.js.map