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
exports.CustomerProductService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const customer_product_entity_1 = require("../../../entities/customers/customer-product.entity");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const product_entity_1 = require("../../../entities/products/product.entity");
let CustomerProductService = class CustomerProductService {
    links;
    customers;
    products;
    constructor(links, customers, products) {
        this.links = links;
        this.customers = customers;
        this.products = products;
    }
    async list(tenantId, customerId) {
        await this.requireCustomer(tenantId, customerId);
        const ids = await this.productIds(tenantId, customerId);
        if (!ids.length)
            return { products: [] };
        const rows = await this.products.find({
            where: { tenant_id: tenantId, id: (0, typeorm_2.In)(ids) },
            select: { id: true, name: true, sku: true, is_active: true },
            order: { name: 'ASC' },
        });
        return {
            products: rows.map((row) => ({
                product_id: row.id,
                name: row.name,
                sku: row.sku ?? null,
                is_active: Boolean(row.is_active),
            })),
        };
    }
    async replace(tenantId, customerId, userId, productIds) {
        await this.requireCustomer(tenantId, customerId);
        if (productIds.length) {
            const known = await this.products.count({ where: { tenant_id: tenantId, id: (0, typeorm_2.In)(productIds) } });
            if (known !== productIds.length)
                throw new common_1.BadRequestException('Uno de los productos ya no existe.');
        }
        const current = new Set(await this.productIds(tenantId, customerId));
        const wanted = new Set(productIds);
        const removed = [...current].filter((id) => !wanted.has(id));
        const added = productIds.filter((id) => !current.has(id));
        await this.links.manager.transaction(async (manager) => {
            const repo = manager.getRepository(customer_product_entity_1.CustomerProduct);
            if (removed.length) {
                await repo.delete({ tenant_id: tenantId, customer_id: customerId, product_id: (0, typeorm_2.In)(removed) });
            }
            if (added.length) {
                await repo.insert(added.map((product_id) => ({ tenant_id: tenantId, customer_id: customerId, product_id, created_by: userId })));
            }
        });
        return this.list(tenantId, customerId);
    }
    async productIds(tenantId, customerId) {
        const rows = await this.links.find({
            where: { tenant_id: tenantId, customer_id: customerId },
            select: { id: true, product_id: true },
        });
        return rows.map((row) => row.product_id);
    }
    async requireCustomer(tenantId, id) {
        if (!(await this.customers.exist({ where: { id, tenant_id: tenantId } }))) {
            throw new common_1.NotFoundException('Cliente no encontrado');
        }
    }
};
exports.CustomerProductService = CustomerProductService;
exports.CustomerProductService = CustomerProductService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(customer_product_entity_1.CustomerProduct)),
    __param(1, (0, typeorm_1.InjectRepository)(customer_entity_1.Customer)),
    __param(2, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], CustomerProductService);
//# sourceMappingURL=customer-product.service.js.map