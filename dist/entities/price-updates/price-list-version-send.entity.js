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
exports.PriceListVersionSend = void 0;
const typeorm_1 = require("typeorm");
let PriceListVersionSend = class PriceListVersionSend {
    id;
    tenant_id;
    version_id;
    price_list_id;
    customer_id;
    channel;
    formats;
    to_email;
    subject;
    status;
    error_message;
    sent_by;
    sent_at;
};
exports.PriceListVersionSend = PriceListVersionSend;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionSend.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionSend.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionSend.prototype, "version_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionSend.prototype, "price_list_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionSend.prototype, "customer_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16 }),
    __metadata("design:type", String)
], PriceListVersionSend.prototype, "channel", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20 }),
    __metadata("design:type", String)
], PriceListVersionSend.prototype, "formats", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionSend.prototype, "to_email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionSend.prototype, "subject", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16, default: 'sent' }),
    __metadata("design:type", String)
], PriceListVersionSend.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionSend.prototype, "error_message", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionSend.prototype, "sent_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PriceListVersionSend.prototype, "sent_at", void 0);
exports.PriceListVersionSend = PriceListVersionSend = __decorate([
    (0, typeorm_1.Entity)('price_list_version_sends'),
    (0, typeorm_1.Index)('price_list_version_send_version_index', ['version_id', 'sent_at']),
    (0, typeorm_1.Index)('price_list_version_send_list_index', ['tenant_id', 'price_list_id', 'sent_at'])
], PriceListVersionSend);
//# sourceMappingURL=price-list-version-send.entity.js.map