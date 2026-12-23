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
exports.FreightListService = exports.FREIGHT_SAT_KEY = exports.FREIGHT_SERVICE_SKU = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const uuid_1 = require("uuid");
const freight_list_entity_1 = require("../../entities/products/freight-list.entity");
const product_entity_1 = require("../../entities/products/product.entity");
const product_item_kind_enum_1 = require("../../entities/products/product-item-kind.enum");
const tenant_submodule_util_1 = require("../rbac/utils/tenant-submodule.util");
const freight_tiers_util_1 = require("./utils/freight-tiers.util");
exports.FREIGHT_SERVICE_SKU = 'FLETE';
exports.FREIGHT_SAT_KEY = '78101801';
let FreightListService = class FreightListService {
    listRepo;
    productRepo;
    constructor(listRepo, productRepo) {
        this.listRepo = listRepo;
        this.productRepo = productRepo;
    }
    enabled(tenantId) {
        return (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.listRepo.manager.query(sql, params), tenantId, tenant_submodule_util_1.PRODUCT_FREIGHT_SUBMODULE);
    }
    async assertEnabled(tenantId) {
        if (!(await this.enabled(tenantId))) {
            throw new common_1.BadRequestException('El flete no está activo para tu organización.');
        }
    }
    async findAll(tenantId) {
        await this.assertEnabled(tenantId);
        const [lists, products] = await Promise.all([
            this.listRepo.find({ where: { tenant_id: tenantId }, order: { name: 'ASC' } }),
            this.productRepo.find({
                where: { tenant_id: tenantId, freight_list_id: (0, typeorm_2.Not)((0, typeorm_2.IsNull)()) },
                select: ['id', 'sku', 'name', 'freight_list_id'],
                order: { name: 'ASC' },
            }),
        ]);
        return lists.map((list) => ({
            ...list,
            products: products
                .filter((product) => product.freight_list_id === list.id)
                .map(({ id, sku, name }) => ({ id, sku, name })),
        }));
    }
    async posConfig(tenantId) {
        if (!(await this.enabled(tenantId)))
            return { service: null, lists: [] };
        const lists = (await this.findAll(tenantId)).filter((list) => list.is_active);
        if (!lists.length)
            return { service: null, lists: [] };
        return {
            service: await this.ensureFreightService(tenantId),
            lists: lists.map((list) => ({
                id: list.id,
                name: list.name,
                tiers: list.tiers,
                product_ids: list.products.map((product) => product.id),
            })),
        };
    }
    async create(dto, tenantId) {
        await this.assertEnabled(tenantId);
        const data = await this.validate(dto, tenantId);
        await this.ensureFreightService(tenantId);
        return this.listRepo.save(this.listRepo.create({ ...data, tenant_id: tenantId }));
    }
    async update(id, dto, tenantId) {
        await this.assertEnabled(tenantId);
        const list = await this.findOne(id, tenantId);
        Object.assign(list, await this.validate(dto, tenantId, id));
        return this.listRepo.save(list);
    }
    async remove(id, tenantId) {
        await this.assertEnabled(tenantId);
        await this.findOne(id, tenantId);
        await this.listRepo.manager.transaction(async (manager) => {
            await manager.update(product_entity_1.Product, { tenant_id: tenantId, freight_list_id: id }, { freight_list_id: null });
            await manager.delete(freight_list_entity_1.FreightList, { id, tenant_id: tenantId });
        });
        return { id };
    }
    async assign(dto, tenantId) {
        await this.assertEnabled(tenantId);
        if (dto.freight_list_id)
            await this.findOne(dto.freight_list_id, tenantId);
        const ids = [...new Set(dto.product_ids)];
        const found = await this.productRepo.count({
            where: { id: (0, typeorm_2.In)(ids), tenant_id: tenantId, item_kind: product_item_kind_enum_1.ProductItemKind.Goods },
        });
        if (found !== ids.length) {
            throw new common_1.BadRequestException('El flete solo se activa en productos de tu catálogo (no en servicios).');
        }
        await this.productRepo.update({ id: (0, typeorm_2.In)(ids), tenant_id: tenantId }, { freight_list_id: dto.freight_list_id });
        return { updated: ids.length };
    }
    async findOne(id, tenantId) {
        const list = await this.listRepo.findOne({ where: { id, tenant_id: tenantId } });
        if (!list)
            throw new common_1.NotFoundException('Lista de flete no encontrada');
        return list;
    }
    async validate(dto, tenantId, currentId) {
        const name = dto.name.trim();
        if (!name)
            throw new common_1.BadRequestException('Escribe el nombre de la lista');
        const { tiers, duplicated } = (0, freight_tiers_util_1.normalizeFreightTiers)(dto.tiers);
        if (duplicated != null) {
            throw new common_1.BadRequestException(`El precio para ${duplicated} pieza(s) está repetido`);
        }
        if (tiers[0].pieces !== 1) {
            throw new common_1.BadRequestException('La lista debe empezar con el precio de 1 pieza');
        }
        const same = await this.listRepo.findOne({
            where: { tenant_id: tenantId, name, ...(currentId ? { id: (0, typeorm_2.Not)(currentId) } : {}) },
        });
        if (same)
            throw new common_1.ConflictException(`Ya existe una lista de flete "${name}"`);
        return { name, tiers, ...(dto.is_active !== undefined ? { is_active: dto.is_active } : {}) };
    }
    async ensureFreightService(tenantId) {
        return this.listRepo.manager.transaction(async (manager) => {
            const current = await this.readFreightService(manager, tenantId);
            if (current)
                return current;
            const taken = await manager.findOne(product_entity_1.Product, { where: { tenant_id: tenantId, sku: exports.FREIGHT_SERVICE_SKU } });
            if (taken) {
                throw new common_1.BadRequestException(`El SKU "${exports.FREIGHT_SERVICE_SKU}" debe ser un servicio con unidad de medida para poder cobrar flete.`);
            }
            const units = await manager.query(`SELECT id FROM uom_catalog WHERE tenant_id = ? AND name = 'Servicio' LIMIT 1`, [tenantId]);
            let unitId = units[0]?.id;
            if (!unitId) {
                unitId = (0, uuid_1.v4)();
                await manager.query(`INSERT INTO uom_catalog (id, tenant_id, name) VALUES (?, ?, 'Servicio')`, [
                    unitId,
                    tenantId,
                ]);
            }
            const product = await manager.save(product_entity_1.Product, manager.create(product_entity_1.Product, {
                tenant_id: tenantId,
                sku: exports.FREIGHT_SERVICE_SKU,
                name: 'Flete',
                item_kind: product_item_kind_enum_1.ProductItemKind.Service,
                sat_clave: exports.FREIGHT_SAT_KEY,
                is_active: true,
            }));
            await manager.query(`INSERT INTO product_uoms (id, product_id, uom_catalog_id, factor, is_base) VALUES (?, ?, ?, 1, 1)`, [(0, uuid_1.v4)(), product.id, unitId]);
            return this.readFreightService(manager, tenantId);
        });
    }
    async readFreightService(manager, tenantId) {
        const rows = await manager.query(`SELECT p.id AS product_id, p.name, p.sku, pu.id AS product_uom_id, u.id AS uom_id, u.name AS uom_name
           FROM products p
           JOIN product_uoms pu ON pu.product_id = p.id AND pu.is_base = 1
           JOIN uom_catalog u ON u.id = pu.uom_catalog_id
          WHERE p.tenant_id = ? AND p.sku = ? AND p.item_kind = 'service' LIMIT 1`, [tenantId, exports.FREIGHT_SERVICE_SKU]);
        return rows[0] ?? null;
    }
};
exports.FreightListService = FreightListService;
exports.FreightListService = FreightListService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(freight_list_entity_1.FreightList)),
    __param(1, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], FreightListService);
//# sourceMappingURL=freight-list.service.js.map