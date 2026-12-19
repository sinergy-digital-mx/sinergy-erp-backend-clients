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
exports.PriceListService = exports.PRICE_LISTS_BY_BRANCH_SUBMODULE = exports.PRICE_LISTS_BY_FISCAL_SUBMODULE = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const price_list_entity_1 = require("../../entities/products/price-list.entity");
const tenant_submodule_util_1 = require("../rbac/utils/tenant-submodule.util");
exports.PRICE_LISTS_BY_FISCAL_SUBMODULE = 'price_lists_by_fiscal';
exports.PRICE_LISTS_BY_BRANCH_SUBMODULE = 'price_lists_by_branch';
let PriceListService = class PriceListService {
    priceListRepository;
    constructor(priceListRepository) {
        this.priceListRepository = priceListRepository;
    }
    async byFiscalEnabled(tenantId) {
        return (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.priceListRepository.manager.query(sql, params), tenantId, exports.PRICE_LISTS_BY_FISCAL_SUBMODULE);
    }
    async resolveFiscal(tenantId, fiscalId) {
        const id = String(fiscalId ?? '').trim();
        if (!id)
            return null;
        const rows = await this.priceListRepository.manager.query('SELECT id FROM fiscal_configurations WHERE id = ? AND tenant_id = ? LIMIT 1', [id, tenantId]);
        if (!rows.length)
            throw new common_1.BadRequestException('La razón social no pertenece a la organización');
        return id;
    }
    async resolveBranch(tenantId, branchId, fiscalId) {
        const id = String(branchId ?? '').trim();
        if (!id)
            return null;
        const rows = await this.priceListRepository.manager.query(`SELECT b.id, b.fiscal_configuration_id
         FROM billing_branches b
         JOIN fiscal_configurations f ON f.id = b.fiscal_configuration_id
        WHERE b.id = ? AND f.tenant_id = ? LIMIT 1`, [id, tenantId]);
        if (!rows.length)
            throw new common_1.BadRequestException('La sucursal no pertenece a la organización');
        if (fiscalId && rows[0].fiscal_configuration_id !== fiscalId) {
            throw new common_1.BadRequestException('La sucursal es de otra razón social');
        }
        return id;
    }
    async create(dto, tenantId) {
        const fiscalId = await this.resolveFiscal(tenantId, dto.fiscal_configuration_id);
        const branchId = await this.resolveBranch(tenantId, dto.billing_branch_id, fiscalId);
        if (!fiscalId && (await this.byFiscalEnabled(tenantId))) {
            throw new common_1.BadRequestException('Elige la razón social de la lista');
        }
        const existing = await this.priceListRepository.findOne({
            where: { tenant_id: tenantId, name: dto.name },
        });
        if (existing) {
            throw new common_1.ConflictException(`Lista de precios "${dto.name}" ya existe`);
        }
        return this.priceListRepository.manager.transaction(async (manager) => {
            const repo = manager.getRepository(price_list_entity_1.PriceList);
            if (dto.is_margin_default === true) {
                await repo.update({ tenant_id: tenantId }, { is_margin_default: false });
            }
            const priceList = await repo.save(repo.create({
                name: dto.name,
                description: dto.description,
                list_number: null,
                margin_percent: dto.margin_percent ?? null,
                tenant_id: tenantId,
                is_active: true,
                is_margin_default: dto.is_margin_default === true,
                fiscal_configuration_id: fiscalId,
                billing_branch_id: branchId,
            }));
            await this.placeAt(manager, tenantId, priceList.id, dto.list_number ?? null);
            return this.normalize(await repo.findOneOrFail({ where: { id: priceList.id } }));
        });
    }
    async findAll(tenantId, fiscalId, branchId) {
        const rows = await this.priceListRepository.find({
            where: { tenant_id: tenantId },
        });
        const names = await this.fiscalNames(tenantId);
        const branches = await this.branchNames(tenantId);
        const filtered = rows
            .filter((row) => !fiscalId || !row.fiscal_configuration_id || row.fiscal_configuration_id === fiscalId)
            .filter((row) => !branchId || !row.billing_branch_id || row.billing_branch_id === branchId);
        return filtered
            .map((row) => ({
            ...this.normalize(row),
            razon_social: row.fiscal_configuration_id ? names.get(row.fiscal_configuration_id) ?? null : null,
            sucursal: row.billing_branch_id ? branches.get(row.billing_branch_id) ?? null : null,
        }))
            .sort((a, b) => {
            const aNumber = a.list_number == null ? Number.MAX_SAFE_INTEGER : a.list_number;
            const bNumber = b.list_number == null ? Number.MAX_SAFE_INTEGER : b.list_number;
            if (aNumber !== bNumber)
                return aNumber - bNumber;
            return a.name.localeCompare(b.name, 'es');
        });
    }
    async findOne(id, tenantId) {
        const priceList = await this.priceListRepository.findOne({
            where: { id, tenant_id: tenantId },
        });
        if (!priceList) {
            throw new common_1.NotFoundException(`Lista de precios con ID ${id} no encontrada`);
        }
        return this.normalize(priceList);
    }
    async update(id, dto, tenantId) {
        const priceList = await this.findOne(id, tenantId);
        if (dto.name && dto.name !== priceList.name) {
            const existing = await this.priceListRepository.findOne({
                where: { tenant_id: tenantId, name: dto.name },
            });
            if (existing) {
                throw new common_1.ConflictException(`Lista de precios "${dto.name}" ya existe`);
            }
        }
        if (dto.name !== undefined)
            priceList.name = dto.name;
        if (dto.description !== undefined)
            priceList.description = dto.description;
        if (dto.margin_percent !== undefined)
            priceList.margin_percent = dto.margin_percent;
        if (dto.is_margin_default !== undefined) {
            priceList.is_margin_default = dto.is_margin_default === true;
        }
        if (dto.fiscal_configuration_id !== undefined) {
            const fiscalId = await this.resolveFiscal(tenantId, dto.fiscal_configuration_id);
            if (!fiscalId && (await this.byFiscalEnabled(tenantId))) {
                throw new common_1.BadRequestException('Elige la razón social de la lista');
            }
            priceList.fiscal_configuration_id = fiscalId;
        }
        if (dto.billing_branch_id !== undefined) {
            priceList.billing_branch_id = await this.resolveBranch(tenantId, dto.billing_branch_id, priceList.fiscal_configuration_id ?? null);
        }
        return this.priceListRepository.manager.transaction(async (manager) => {
            const repo = manager.getRepository(price_list_entity_1.PriceList);
            if (dto.is_margin_default === true) {
                await repo.update({ tenant_id: tenantId }, { is_margin_default: false });
            }
            const { list_number: _ignored, ...fields } = priceList;
            await repo.save({ ...fields, id: priceList.id });
            if (dto.list_number != null && dto.list_number !== priceList.list_number) {
                await this.placeAt(manager, tenantId, priceList.id, dto.list_number);
            }
            return this.normalize(await repo.findOneOrFail({ where: { id: priceList.id } }));
        });
    }
    async placeAt(manager, tenantId, listId, target) {
        const repo = manager.getRepository(price_list_entity_1.PriceList);
        const rows = (await repo.find({ where: { tenant_id: tenantId } })).map((row) => this.normalize(row));
        rows.sort((a, b) => {
            const aNumber = a.list_number ?? Number.MAX_SAFE_INTEGER;
            const bNumber = b.list_number ?? Number.MAX_SAFE_INTEGER;
            if (aNumber !== bNumber)
                return aNumber - bNumber;
            const aTime = new Date(a.created_at).getTime() || 0;
            const bTime = new Date(b.created_at).getTime() || 0;
            return aTime - bTime || a.name.localeCompare(b.name, 'es');
        });
        const ordered = rows.filter((row) => row.id !== listId);
        const moving = rows.find((row) => row.id === listId);
        if (moving) {
            const index = target == null
                ? moving.list_number == null
                    ? ordered.length
                    : Math.min(rows.indexOf(moving), ordered.length)
                : Math.min(Math.max(target, 1), ordered.length + 1) - 1;
            ordered.splice(index, 0, moving);
        }
        for (const [index, row] of ordered.entries()) {
            const number = index + 1;
            if (row.list_number !== number) {
                await repo.update({ id: row.id, tenant_id: tenantId }, { list_number: number });
            }
        }
    }
    async duplicate(id, tenantId, input) {
        const source = await this.findOne(id, tenantId);
        const name = String(input.name ?? '').trim();
        if (!name)
            throw new common_1.BadRequestException('Escribe el nombre de la lista nueva');
        const taken = await this.priceListRepository.findOne({ where: { tenant_id: tenantId, name } });
        if (taken)
            throw new common_1.ConflictException(`Lista de precios "${name}" ya existe`);
        const fiscalId = input.fiscal_configuration_id === undefined
            ? source.fiscal_configuration_id ?? null
            : await this.resolveFiscal(tenantId, input.fiscal_configuration_id);
        if (!fiscalId && (await this.byFiscalEnabled(tenantId))) {
            throw new common_1.BadRequestException('Elige la razón social de la lista nueva');
        }
        const branchId = input.billing_branch_id === undefined
            ? source.billing_branch_id ?? null
            : await this.resolveBranch(tenantId, input.billing_branch_id, fiscalId);
        const created = await this.priceListRepository.manager.transaction(async (manager) => {
            const repo = manager.getRepository(price_list_entity_1.PriceList);
            const copy = await repo.save(repo.create({
                name,
                description: source.description,
                list_number: null,
                margin_percent: source.margin_percent ?? null,
                tenant_id: tenantId,
                is_active: true,
                is_margin_default: false,
                fiscal_configuration_id: fiscalId,
                billing_branch_id: branchId,
            }));
            const columns = await manager.query('SHOW COLUMNS FROM product_prices');
            const fields = columns.map((column) => column.Field).filter((field) => !['id', 'price_list_id', 'created_at', 'updated_at'].includes(field));
            const rows = await manager.query(`SELECT ${fields.map((field) => `\`${field}\``).join(', ')} FROM product_prices WHERE price_list_id = ?`, [source.id]);
            for (let index = 0; index < rows.length; index += 200) {
                const chunk = rows.slice(index, index + 200);
                const placeholders = chunk.map(() => `(${['?', '?', ...fields.map(() => '?'), 'NOW()', 'NOW()'].join(', ')})`).join(', ');
                const params = chunk.flatMap((row) => [(0, uuid_1.v4)(), copy.id, ...fields.map((field) => row[field])]);
                await manager.query(`INSERT INTO product_prices (id, price_list_id, ${fields.map((field) => `\`${field}\``).join(', ')}, created_at, updated_at) VALUES ${placeholders}`, params);
            }
            await this.placeAt(manager, tenantId, copy.id, null);
            return copy.id;
        });
        const names = await this.fiscalNames(tenantId);
        const saved = this.normalize(await this.priceListRepository.findOneOrFail({ where: { id: created } }));
        const branches = await this.branchNames(tenantId);
        return {
            ...saved,
            razon_social: saved.fiscal_configuration_id ? names.get(saved.fiscal_configuration_id) ?? null : null,
            sucursal: saved.billing_branch_id ? branches.get(saved.billing_branch_id) ?? null : null,
        };
    }
    async branchNames(tenantId) {
        const rows = await this.priceListRepository.manager.query(`SELECT b.id, b.code
         FROM billing_branches b
         JOIN fiscal_configurations f ON f.id = b.fiscal_configuration_id
        WHERE f.tenant_id = ?`, [tenantId]);
        return new Map(rows.map((row) => [row.id, row.code]));
    }
    async fiscalNames(tenantId) {
        const rows = await this.priceListRepository.manager.query('SELECT id, razon_social FROM fiscal_configurations WHERE tenant_id = ?', [tenantId]);
        return new Map(rows.map((row) => [row.id, row.razon_social]));
    }
    normalize(list) {
        list.list_number = list.list_number == null ? null : Number(list.list_number);
        list.margin_percent = list.margin_percent == null ? null : Number(list.margin_percent);
        list.is_margin_default = list.is_margin_default === true || Number(list.is_margin_default) === 1;
        return list;
    }
    async remove(id, tenantId) {
        const priceList = await this.findOne(id, tenantId);
        await this.priceListRepository.manager.transaction(async (manager) => {
            await manager.getRepository(price_list_entity_1.PriceList).remove(priceList);
            await this.placeAt(manager, tenantId, null, null);
        });
    }
};
exports.PriceListService = PriceListService;
exports.PriceListService = PriceListService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(price_list_entity_1.PriceList)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], PriceListService);
//# sourceMappingURL=price-list.service.js.map