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
exports.PriceListService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const price_list_entity_1 = require("../../entities/products/price-list.entity");
let PriceListService = class PriceListService {
    priceListRepository;
    constructor(priceListRepository) {
        this.priceListRepository = priceListRepository;
    }
    async create(dto, tenantId) {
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
            }));
            await this.placeAt(manager, tenantId, priceList.id, dto.list_number ?? null);
            return this.normalize(await repo.findOneOrFail({ where: { id: priceList.id } }));
        });
    }
    async findAll(tenantId) {
        const rows = await this.priceListRepository.find({
            where: { tenant_id: tenantId },
        });
        return rows.map((row) => this.normalize(row)).sort((a, b) => {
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