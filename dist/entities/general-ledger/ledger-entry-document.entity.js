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
exports.LedgerEntryDocument = void 0;
const typeorm_1 = require("typeorm");
const ledger_entry_entity_1 = require("./ledger-entry.entity");
let LedgerEntryDocument = class LedgerEntryDocument {
    id;
    entry_id;
    entry;
    source_type;
    source_id;
    active_key;
    date;
    folio;
    invoice_folio;
    uuid;
    rfc;
    name;
    total;
};
exports.LedgerEntryDocument = LedgerEntryDocument;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], LedgerEntryDocument.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerEntryDocument.prototype, "entry_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_entry_entity_1.LedgerEntry, (entry) => entry.documents, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'entry_id' }),
    __metadata("design:type", ledger_entry_entity_1.LedgerEntry)
], LedgerEntryDocument.prototype, "entry", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20 }),
    __metadata("design:type", String)
], LedgerEntryDocument.prototype, "source_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerEntryDocument.prototype, "source_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', nullable: true, default: 1 }),
    __metadata("design:type", Object)
], LedgerEntryDocument.prototype, "active_key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date' }),
    __metadata("design:type", String)
], LedgerEntryDocument.prototype, "date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryDocument.prototype, "folio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryDocument.prototype, "invoice_folio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryDocument.prototype, "uuid", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryDocument.prototype, "rfc", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryDocument.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], LedgerEntryDocument.prototype, "total", void 0);
exports.LedgerEntryDocument = LedgerEntryDocument = __decorate([
    (0, typeorm_1.Entity)('gl_entry_documents'),
    (0, typeorm_1.Index)('idx_gl_document_entry', ['entry_id']),
    (0, typeorm_1.Index)('UQ_gl_document_source', ['source_type', 'source_id', 'active_key'], { unique: true })
], LedgerEntryDocument);
//# sourceMappingURL=ledger-entry-document.entity.js.map