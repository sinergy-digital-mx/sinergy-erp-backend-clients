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
exports.LedgerEntry = void 0;
const typeorm_1 = require("typeorm");
const ledger_entry_document_entity_1 = require("./ledger-entry-document.entity");
const ledger_entry_line_entity_1 = require("./ledger-entry-line.entity");
let LedgerEntry = class LedgerEntry {
    id;
    tenant_id;
    fiscal_configuration_id;
    type;
    number;
    number_scope;
    date;
    period;
    concept;
    status;
    rule_key;
    is_edited;
    total_debit;
    total_credit;
    document_count;
    created_by;
    posted_by;
    posted_at;
    cancel_reason;
    lines;
    documents;
    created_at;
    updated_at;
};
exports.LedgerEntry = LedgerEntry;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], LedgerEntry.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 8 }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], LedgerEntry.prototype, "number", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 7, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntry.prototype, "number_scope", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 7 }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "period", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200 }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "concept", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 10, default: 'draft' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 24, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntry.prototype, "rule_key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', width: 1, default: 0 }),
    __metadata("design:type", Boolean)
], LedgerEntry.prototype, "is_edited", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], LedgerEntry.prototype, "total_debit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], LedgerEntry.prototype, "total_credit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], LedgerEntry.prototype, "document_count", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntry.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntry.prototype, "posted_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], LedgerEntry.prototype, "posted_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntry.prototype, "cancel_reason", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ledger_entry_line_entity_1.LedgerEntryLine, (line) => line.entry),
    __metadata("design:type", Array)
], LedgerEntry.prototype, "lines", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ledger_entry_document_entity_1.LedgerEntryDocument, (document) => document.entry),
    __metadata("design:type", Array)
], LedgerEntry.prototype, "documents", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], LedgerEntry.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], LedgerEntry.prototype, "updated_at", void 0);
exports.LedgerEntry = LedgerEntry = __decorate([
    (0, typeorm_1.Entity)('gl_entries'),
    (0, typeorm_1.Index)('UQ_gl_entry_number', ['fiscal_configuration_id', 'type', 'number_scope', 'number'], { unique: true }),
    (0, typeorm_1.Index)('idx_gl_entry_period', ['fiscal_configuration_id', 'period', 'status'])
], LedgerEntry);
//# sourceMappingURL=ledger-entry.entity.js.map