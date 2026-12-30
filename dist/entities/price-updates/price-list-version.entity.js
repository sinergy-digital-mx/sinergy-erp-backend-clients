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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceListVersion = void 0;
const typeorm_1 = require("typeorm");
let PriceListVersion = class PriceListVersion {
    id;
    tenant_id;
    number;
    name;
    status;
    valid_from;
    valid_from_time;
    valid_to;
    scheduled_at;
    scheduled_by;
    notes;
    price_list_ids;
    editable_list_ids;
    base_version_id;
    created_by;
    published_by;
    published_at;
    superseded_at;
    created_at;
    updated_at;
};
exports.PriceListVersion = PriceListVersion;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersion.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersion.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], PriceListVersion.prototype, "number", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], PriceListVersion.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16, default: 'draft' }),
    __metadata("design:type", String)
], PriceListVersion.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "valid_from", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 5, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "valid_from_time", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "valid_to", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "scheduled_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "scheduled_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "price_list_ids", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "editable_list_ids", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "base_version_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "published_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "published_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersion.prototype, "superseded_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PriceListVersion.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PriceListVersion.prototype, "updated_at", void 0);
exports.PriceListVersion = PriceListVersion = __decorate([
    (0, typeorm_1.Entity)('price_list_versions'),
    (0, typeorm_1.Index)('price_list_version_number_unique', ['tenant_id', 'number'], { unique: true }),
    (0, typeorm_1.Index)('price_list_version_status_index', ['tenant_id', 'status'])
], PriceListVersion);
//# sourceMappingURL=price-list-version.entity.js.map