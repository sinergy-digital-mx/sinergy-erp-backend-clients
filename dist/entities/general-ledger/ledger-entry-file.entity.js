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
exports.LedgerEntryFile = void 0;
const typeorm_1 = require("typeorm");
let LedgerEntryFile = class LedgerEntryFile {
    id;
    tenant_id;
    entry_id;
    source_type;
    source_id;
    file_name;
    s3_key;
    mime_type;
    file_size;
    uploaded_by;
    created_at;
};
exports.LedgerEntryFile = LedgerEntryFile;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], LedgerEntryFile.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerEntryFile.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Index)('idx_gl_entry_file_entry'),
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], LedgerEntryFile.prototype, "entry_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryFile.prototype, "source_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryFile.prototype, "source_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200 }),
    __metadata("design:type", String)
], LedgerEntryFile.prototype, "file_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500 }),
    __metadata("design:type", String)
], LedgerEntryFile.prototype, "s3_key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 100 }),
    __metadata("design:type", String)
], LedgerEntryFile.prototype, "mime_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], LedgerEntryFile.prototype, "file_size", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], LedgerEntryFile.prototype, "uploaded_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], LedgerEntryFile.prototype, "created_at", void 0);
exports.LedgerEntryFile = LedgerEntryFile = __decorate([
    (0, typeorm_1.Entity)('gl_entry_files'),
    (0, typeorm_1.Index)('idx_gl_entry_file_source', ['source_type', 'source_id'])
], LedgerEntryFile);
//# sourceMappingURL=ledger-entry-file.entity.js.map