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
exports.TrucksService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const truck_entity_1 = require("../../entities/logistics/truck.entity");
const billing_branch_entity_1 = require("../../entities/billing/billing-branch.entity");
const shipping_entity_1 = require("../../entities/logistics/shipping.entity");
const user_entity_1 = require("../../entities/users/user.entity");
const user_branch_scope_util_1 = require("../../common/user-branch-scope.util");
const s3_service_1 = require("../../common/services/s3.service");
const carta_porte_util_1 = require("../shippings/utils/carta-porte.util");
function driverName(driver) {
    if (!driver)
        return null;
    const name = [driver.first_name, driver.last_name].filter(Boolean).join(' ').trim();
    return name || driver.email?.trim() || null;
}
function rawText(row, ...keys) {
    const index = new Map();
    for (const [key, value] of Object.entries(row)) {
        index.set(key.toLowerCase(), value);
    }
    for (const key of keys) {
        const value = index.get(key.toLowerCase());
        if (value == null)
            continue;
        const text = String(value).trim();
        if (text)
            return text;
    }
    return null;
}
function shippingDay(value) {
    if (!value)
        return null;
    if (typeof value === 'string')
        return value.slice(0, 10);
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
let TrucksService = class TrucksService {
    repo;
    shippingRepo;
    branchRepo;
    userRepo;
    s3Service;
    constructor(repo, shippingRepo, branchRepo, userRepo, s3Service) {
        this.repo = repo;
        this.shippingRepo = shippingRepo;
        this.branchRepo = branchRepo;
        this.userRepo = userRepo;
        this.s3Service = s3Service;
    }
    async create(dto, tenantId) {
        if (dto.placa) {
            await this.assertPlacaUnique(tenantId, dto.placa);
        }
        this.sanitizeGps(dto);
        await this.sanitizeBranch(dto, tenantId);
        await this.assertGpsUnitUnique(tenantId, dto.gps_unit_uid);
        const truck = this.repo.create({
            ...dto,
            gps_unit_uid: dto.gps_unit_uid ?? null,
            gps_unit_name: dto.gps_unit_name ?? null,
            tenant_id: tenantId,
            status: dto.status || 'active',
        });
        const saved = await this.repo.save(truck);
        return this.present(saved, tenantId);
    }
    async findAll(tenantId, query, userId, unrestricted = false) {
        let page = Number(query?.page) || 1;
        let limit = Number(query?.limit) || 20;
        if (page < 1)
            page = 1;
        if (limit < 1)
            limit = 1;
        if (limit > 100)
            limit = 100;
        const qb = this.repo
            .createQueryBuilder('truck')
            .leftJoinAndSelect('truck.default_billing_branch', 'default_branch')
            .where('truck.tenant_id = :tenantId', { tenantId });
        if (query?.search) {
            qb.andWhere('(LOWER(truck.name) LIKE LOWER(:search) OR LOWER(truck.placa) LIKE LOWER(:search) OR LOWER(truck.code) LIKE LOWER(:search) OR LOWER(truck.serial_number) LIKE LOWER(:search))', { search: `%${query.search}%` });
        }
        if (query?.status) {
            qb.andWhere('truck.status = :status', { status: query.status });
        }
        const requestedIds = (query?.billing_branch_ids ?? '')
            .split(',')
            .map((id) => id.trim())
            .filter((id) => id.length > 0);
        let branchIds = requestedIds;
        if (userId && !unrestricted && requestedIds.length) {
            const allowed = await (0, user_branch_scope_util_1.callerBranchIds)(this.userRepo, tenantId, userId);
            branchIds = (0, user_branch_scope_util_1.narrowBranchIds)(allowed, requestedIds) ?? [];
        }
        const assignedOnly = query?.assigned_only === '1' || query?.assigned_only === 'true';
        if (requestedIds.length && !branchIds.length) {
            qb.andWhere('1 = 0');
        }
        else if (branchIds.length && assignedOnly) {
            qb.andWhere('truck.default_billing_branch_id IN (:...branchIds)', {
                branchIds,
            });
        }
        else if (branchIds.length) {
            qb.andWhere('(truck.default_billing_branch_id IN (:...branchIds) OR truck.default_billing_branch_id IS NULL)', { branchIds });
        }
        qb.orderBy('truck.created_at', 'DESC');
        const total = await qb.getCount();
        const rows = await qb
            .skip((page - 1) * limit)
            .take(limit)
            .getMany();
        const data = await this.presentMany(rows, tenantId);
        const totalPages = Math.ceil(total / limit) || 1;
        return {
            data,
            total,
            page,
            limit,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1,
        };
    }
    async findOne(id, tenantId) {
        const truck = await this.getByIdOrFail(id, tenantId);
        return this.present(truck, tenantId);
    }
    async update(id, dto, tenantId) {
        const truck = await this.getByIdOrFail(id, tenantId);
        if (dto.placa && dto.placa !== truck.placa) {
            await this.assertPlacaUnique(tenantId, dto.placa, id);
        }
        this.sanitizeGps(dto);
        await this.sanitizeBranch(dto, tenantId);
        if (dto.gps_unit_uid !== undefined) {
            await this.assertGpsUnitUnique(tenantId, dto.gps_unit_uid, id);
        }
        Object.assign(truck, dto);
        const saved = await this.repo.save(truck);
        return this.present(saved, tenantId);
    }
    async deactivate(id, tenantId) {
        const truck = await this.getByIdOrFail(id, tenantId);
        truck.status = 'inactive';
        const saved = await this.repo.save(truck);
        return this.present(saved, tenantId);
    }
    async uploadPhoto(id, tenantId, file) {
        const truck = await this.getByIdOrFail(id, tenantId);
        if (truck.photo) {
            await this.s3Service.deleteFile(truck.photo).catch(() => undefined);
        }
        const s3Key = await this.s3Service.uploadEntityFile(tenantId, 'trucks', id, 'photo', file.buffer, file.originalname, file.mimetype);
        truck.photo = s3Key;
        const saved = await this.repo.save(truck);
        return this.present(saved, tenantId);
    }
    async sanitizeBranch(dto, tenantId) {
        if (dto.default_billing_branch_id === undefined)
            return;
        const branchId = dto.default_billing_branch_id?.trim() || null;
        dto.default_billing_branch_id = branchId;
        if (!branchId)
            return;
        const found = await this.branchRepo
            .createQueryBuilder('branch')
            .innerJoin('branch.fiscal_configuration', 'fiscal')
            .where('branch.id = :branchId', { branchId })
            .andWhere('fiscal.tenant_id = :tenantId', { tenantId })
            .getOne();
        if (!found) {
            throw new common_1.BadRequestException('Esa sucursal no pertenece a la organización');
        }
    }
    sanitizeGps(dto) {
        if (dto.gps_unit_uid === undefined && dto.gps_unit_name === undefined)
            return;
        const uid = dto.gps_unit_uid?.trim() || null;
        dto.gps_unit_uid = uid;
        dto.gps_unit_name = uid ? dto.gps_unit_name?.trim() || null : null;
    }
    async assertGpsUnitUnique(tenantId, gpsUnitUid, excludeId) {
        if (!gpsUnitUid)
            return;
        const qb = this.repo
            .createQueryBuilder('truck')
            .where('truck.tenant_id = :tenantId', { tenantId })
            .andWhere('truck.gps_unit_uid = :gpsUnitUid', { gpsUnitUid });
        if (excludeId)
            qb.andWhere('truck.id != :excludeId', { excludeId });
        const existing = await qb.getOne();
        if (existing) {
            throw new common_1.ConflictException('Esa unidad GPS ya está enlazada a otro camión.');
        }
    }
    async present(truck, tenantId) {
        const [presented] = await this.presentMany([truck], tenantId);
        return presented;
    }
    async presentMany(trucks, tenantId) {
        const withPhoto = await Promise.all(trucks.map((truck) => this.toResponseWithPhotoUrl(truck)));
        if (!withPhoto.length)
            return withPhoto;
        const active = await this.shippingRepo.find({
            where: {
                tenant_id: tenantId,
                truck_id: (0, typeorm_2.In)(withPhoto.map((truck) => truck.id)),
                status: (0, typeorm_2.In)([...shipping_entity_1.ACTIVE_SHIPPING_STATUSES]),
            },
            relations: { driver: true },
        });
        const busy = new Map();
        for (const row of active) {
            const current = busy.get(row.truck_id);
            const rowDay = shippingDay(row.shipping_date);
            const currentDay = current ? shippingDay(current.shipping_date) : null;
            if (!current || (rowDay && currentDay && rowDay > currentDay)) {
                busy.set(row.truck_id, row);
            }
        }
        const fiscalByBranch = await this.loadFiscalLabels(withPhoto
            .map((truck) => truck.default_billing_branch_id)
            .filter((id) => !!id), tenantId);
        return withPhoto.map((truck) => {
            const shipping = busy.get(truck.id);
            const fiscal = truck.default_billing_branch_id
                ? fiscalByBranch.get(truck.default_billing_branch_id)
                : undefined;
            return Object.assign(truck, {
                active_shipping_id: shipping?.id ?? null,
                active_shipping_folio: shipping?.folio ?? null,
                active_shipping_status: shipping?.status ?? null,
                active_shipping_date: shipping ? shippingDay(shipping.shipping_date) : null,
                active_shipping_driver_name: shipping ? driverName(shipping.driver) : null,
                default_billing_fiscal_prefix: fiscal?.prefix ?? null,
                default_billing_razon_social: fiscal?.razonSocial ?? null,
            });
        });
    }
    async loadFiscalLabels(branchIds, tenantId) {
        const ids = [...new Set(branchIds)];
        const labels = new Map();
        if (!ids.length)
            return labels;
        const rows = await this.branchRepo
            .createQueryBuilder('branch')
            .innerJoin('branch.fiscal_configuration', 'fiscal')
            .select('branch.id', 'id')
            .addSelect('fiscal.prefix', 'prefix')
            .addSelect('fiscal.razon_social', 'razon_social')
            .where('branch.id IN (:...ids)', { ids })
            .andWhere('fiscal.tenant_id = :tenantId', { tenantId })
            .getRawMany();
        for (const row of rows) {
            const id = rawText(row, 'id', 'branch_id');
            if (!id)
                continue;
            labels.set(id, {
                prefix: rawText(row, 'prefix', 'fiscal_prefix'),
                razonSocial: rawText(row, 'razon_social', 'fiscal_razon_social'),
            });
        }
        return labels;
    }
    async getByIdOrFail(id, tenantId) {
        const truck = await this.repo.findOne({
            where: { id, tenant_id: tenantId },
            relations: { default_billing_branch: true },
        });
        if (!truck) {
            throw new common_1.NotFoundException('Camión no encontrado');
        }
        return truck;
    }
    async toResponseWithPhotoUrl(truck) {
        const check = (0, carta_porte_util_1.assessTruck)(truck);
        const photo = truck.photo
            ? await this.s3Service.getSignedUrl(truck.photo, 900).catch(() => truck.photo)
            : truck.photo;
        return {
            ...truck,
            photo,
            default_billing_branch_name: truck.default_billing_branch?.code?.trim() || null,
            default_billing_branch_prefix: truck.default_billing_branch?.prefix?.trim() || null,
            carta_porte_ready: check.ready,
            carta_porte_missing: check.missing,
        };
    }
    async assertPlacaUnique(tenantId, placa, excludeId) {
        const qb = this.repo
            .createQueryBuilder('truck')
            .where('truck.tenant_id = :tenantId', { tenantId })
            .andWhere('truck.placa = :placa', { placa });
        if (excludeId) {
            qb.andWhere('truck.id != :excludeId', { excludeId });
        }
        const existing = await qb.getOne();
        if (existing) {
            throw new common_1.ConflictException('Ya existe un camión con esa placa en esta organización');
        }
    }
};
exports.TrucksService = TrucksService;
exports.TrucksService = TrucksService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(truck_entity_1.Truck)),
    __param(1, (0, typeorm_1.InjectRepository)(shipping_entity_1.Shipping)),
    __param(2, (0, typeorm_1.InjectRepository)(billing_branch_entity_1.BillingBranch)),
    __param(3, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        s3_service_1.S3Service])
], TrucksService);
//# sourceMappingURL=trucks.service.js.map