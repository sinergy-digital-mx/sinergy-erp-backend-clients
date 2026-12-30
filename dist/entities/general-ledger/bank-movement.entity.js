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
exports.BankMovement = void 0;
const typeorm_1 = require("typeorm");
let BankMovement = class BankMovement {
    id;
    tenant_id;
    fiscal_configuration_id;
    bank_account_id;
    import_id;
    position;
    date;
    description;
    reference;
    amount;
    balance;
    fingerprint;
    entry_id;
    match_kind;
    created_by;
    created_at;
};
exports.BankMovement = BankMovement;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], BankMovement.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], BankMovement.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], BankMovement.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], BankMovement.prototype, "bank_account_id", void 0);
__decorate([
    (0, typeorm_1.Index)('idx_gl_bank_movement_import'),
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], BankMovement.prototype, "import_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], BankMovement.prototype, "position", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date' }),
    __metadata("design:type", String)
], BankMovement.prototype, "date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 300, default: '' }),
    __metadata("design:type", String)
], BankMovement.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80, nullable: true }),
    __metadata("design:type", Object)
], BankMovement.prototype, "reference", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 2 }),
    __metadata("design:type", Number)
], BankMovement.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 2, nullable: true }),
    __metadata("design:type", Object)
], BankMovement.prototype, "balance", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 64 }),
    __metadata("design:type", String)
], BankMovement.prototype, "fingerprint", void 0);
__decorate([
    (0, typeorm_1.Index)('idx_gl_bank_movement_entry'),
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], BankMovement.prototype, "entry_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 8, nullable: true }),
    __metadata("design:type", Object)
], BankMovement.prototype, "match_kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], BankMovement.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], BankMovement.prototype, "created_at", void 0);
exports.BankMovement = BankMovement = __decorate([
    (0, typeorm_1.Entity)('gl_bank_movements'),
    (0, typeorm_1.Index)('uq_gl_bank_movement', ['bank_account_id', 'fingerprint'], { unique: true }),
    (0, typeorm_1.Index)('idx_gl_bank_movement_date', ['bank_account_id', 'date'])
], BankMovement);
//# sourceMappingURL=bank-movement.entity.js.map