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
exports.LedgerEntryLine = void 0;
const typeorm_1 = require("typeorm");
const ledger_entry_entity_1 = require("./ledger-entry.entity");
let LedgerEntryLine = class LedgerEntryLine {
    id;
    entry_id;
    entry;
    line_number;
    account_id;
    reference;
    description;
    debit;
    credit;
    billing_branch_id;
};
exports.LedgerEntryLine = LedgerEntryLine;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], LedgerEntryLine.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerEntryLine.prototype, "entry_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_entry_entity_1.LedgerEntry, (entry) => entry.lines, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'entry_id' }),
    __metadata("design:type", ledger_entry_entity_1.LedgerEntry)
], LedgerEntryLine.prototype, "entry", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], LedgerEntryLine.prototype, "line_number", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerEntryLine.prototype, "account_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryLine.prototype, "reference", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryLine.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], LedgerEntryLine.prototype, "debit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], LedgerEntryLine.prototype, "credit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryLine.prototype, "billing_branch_id", void 0);
exports.LedgerEntryLine = LedgerEntryLine = __decorate([
    (0, typeorm_1.Entity)('gl_entry_lines'),
    (0, typeorm_1.Index)('idx_gl_line_entry', ['entry_id', 'line_number']),
    (0, typeorm_1.Index)('idx_gl_line_account', ['account_id'])
], LedgerEntryLine);
//# sourceMappingURL=ledger-entry-line.entity.js.map