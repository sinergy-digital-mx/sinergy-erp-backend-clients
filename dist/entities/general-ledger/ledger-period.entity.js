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
exports.LedgerPeriod = void 0;
const typeorm_1 = require("typeorm");
let LedgerPeriod = class LedgerPeriod {
    id;
    tenant_id;
    fiscal_configuration_id;
    period;
    closed_by;
    closed_at;
};
exports.LedgerPeriod = LedgerPeriod;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], LedgerPeriod.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerPeriod.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerPeriod.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 7 }),
    __metadata("design:type", String)
], LedgerPeriod.prototype, "period", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], LedgerPeriod.prototype, "closed_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime' }),
    __metadata("design:type", Date)
], LedgerPeriod.prototype, "closed_at", void 0);
exports.LedgerPeriod = LedgerPeriod = __decorate([
    (0, typeorm_1.Entity)('gl_periods'),
    (0, typeorm_1.Index)('UQ_gl_period', ['fiscal_configuration_id', 'period'], { unique: true })
], LedgerPeriod);
//# sourceMappingURL=ledger-period.entity.js.map