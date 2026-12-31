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
exports.BulkEmailsPublicController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const bulk_email_events_service_1 = require("./services/bulk-email-events.service");
const bulk_email_settings_service_1 = require("./services/bulk-email-settings.service");
const unsubscribe_page_util_1 = require("./utils/unsubscribe-page.util");
const webhook_signature_util_1 = require("./utils/webhook-signature.util");
let BulkEmailsPublicController = class BulkEmailsPublicController {
    events;
    settings;
    constructor(events, settings) {
        this.events = events;
        this.settings = settings;
    }
    async unsubscribePage(id) {
        if (id === 'prueba')
            return (0, unsubscribe_page_util_1.unsubscribePage)({ state: 'test' });
        const info = await this.events.unsubscribeInfo(id);
        return info ? (0, unsubscribe_page_util_1.unsubscribePage)({ state: info.suppressed ? 'done' : 'ask', ...info }) : (0, unsubscribe_page_util_1.unsubscribePage)({ state: 'missing' });
    }
    async unsubscribe(id, body) {
        if (id === 'prueba')
            return (0, unsubscribe_page_util_1.unsubscribePage)({ state: 'test' });
        const back = body?.action === 'back';
        await (back ? this.events.resubscribe(id) : this.events.unsubscribe(id));
        const info = await this.events.unsubscribeInfo(id);
        return info ? (0, unsubscribe_page_util_1.unsubscribePage)({ state: info.suppressed ? 'done' : 'back', ...info }) : (0, unsubscribe_page_util_1.unsubscribePage)({ state: 'missing' });
    }
    async image(id, res) {
        const { buffer, type } = await this.settings.readImage(id);
        res.set({
            'Content-Type': type,
            'Cache-Control': 'public, max-age=31536000, immutable',
            'X-Content-Type-Options': 'nosniff',
            'Cross-Origin-Resource-Policy': 'cross-origin',
        });
        res.end(buffer);
    }
    async event(organizationId, req, id, timestamp, signature) {
        const secret = await this.settings.trackingSecret(organizationId);
        const raw = req.rawBody?.toString('utf8') ?? '';
        if (!secret || !(0, webhook_signature_util_1.isValidSignature)(secret, { id, timestamp, signature }, raw))
            throw new common_1.UnauthorizedException();
        await this.events.handle(organizationId, JSON.parse(raw));
        return { ok: true };
    }
};
exports.BulkEmailsPublicController = BulkEmailsPublicController;
__decorate([
    (0, common_1.Get)('baja/:id'),
    (0, common_1.Header)('Content-Type', 'text/html; charset=utf-8'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], BulkEmailsPublicController.prototype, "unsubscribePage", null);
__decorate([
    (0, common_1.Post)('baja/:id'),
    (0, common_1.HttpCode)(200),
    (0, common_1.Header)('Content-Type', 'text/html; charset=utf-8'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], BulkEmailsPublicController.prototype, "unsubscribe", null);
__decorate([
    (0, common_1.Get)('images/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], BulkEmailsPublicController.prototype, "image", null);
__decorate([
    (0, common_1.Post)('events/:organizationId'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)('organizationId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Headers)('svix-id')),
    __param(3, (0, common_1.Headers)('svix-timestamp')),
    __param(4, (0, common_1.Headers)('svix-signature')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, String, String]),
    __metadata("design:returntype", Promise)
], BulkEmailsPublicController.prototype, "event", null);
exports.BulkEmailsPublicController = BulkEmailsPublicController = __decorate([
    (0, swagger_1.ApiExcludeController)(),
    (0, common_1.Controller)('public/bulk-emails'),
    __metadata("design:paramtypes", [bulk_email_events_service_1.BulkEmailEventsService,
        bulk_email_settings_service_1.BulkEmailSettingsService])
], BulkEmailsPublicController);
//# sourceMappingURL=bulk-emails-public.controller.js.map