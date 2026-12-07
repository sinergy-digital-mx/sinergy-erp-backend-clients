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
var PublicLeadsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PublicLeadsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const lead_entity_1 = require("../../entities/leads/lead.entity");
const lead_status_entity_1 = require("../../entities/leads/lead-status.entity");
const lead_activity_entity_1 = require("../../entities/leads/lead-activity.entity");
const public_leads_config_1 = require("./public-leads.config");
const public_lead_guards_util_1 = require("./utils/public-lead-guards.util");
let PublicLeadsService = PublicLeadsService_1 = class PublicLeadsService {
    leadRepo;
    statusRepo;
    activityRepo;
    logger = new common_1.Logger(PublicLeadsService_1.name);
    limiter = new public_lead_guards_util_1.SlidingWindowLimiter();
    constructor(leadRepo, statusRepo, activityRepo) {
        this.leadRepo = leadRepo;
        this.statusRepo = statusRepo;
        this.activityRepo = activityRepo;
    }
    async submit(dto, ctx) {
        const form = (0, public_leads_config_1.findPublicLeadForm)(dto.form_key);
        if (!form)
            throw new common_1.NotFoundException('Formulario no encontrado');
        const allowed = (0, public_leads_config_1.allowedOriginsFor)(form);
        const origin = (ctx.origin ?? '').replace(/\/$/, '');
        if (!allowed.length || !allowed.includes(origin)) {
            this.logger.warn(`Origen no permitido para ${form.key}: ${origin || '(sin origen)'} · ${ctx.ip}`);
            throw new common_1.ForbiddenException('Origen no permitido');
        }
        const L = public_leads_config_1.PUBLIC_LEAD_LIMITS;
        const email = dto.email.toLowerCase();
        if (!this.limiter.hit(`ip10:${ctx.ip}`, L.perIpWindowMs, L.perIpMax) ||
            !this.limiter.hit(`ipday:${ctx.ip}`, 24 * 60 * 60 * 1000, L.perIpDailyMax) ||
            !this.limiter.hit(`mail:${form.key}:${email}`, 24 * 60 * 60 * 1000, L.perEmailDailyMax)) {
            throw new common_1.HttpException('Demasiados envíos. Intenta más tarde.', common_1.HttpStatus.TOO_MANY_REQUESTS);
        }
        const verdict = (0, public_lead_guards_util_1.checkSpam)(dto);
        if (verdict.spam) {
            this.logger.warn(`Envío descartado (${verdict.reason}) · ${form.key} · ${ctx.ip}`);
            return { ok: true };
        }
        const secret = process.env[form.turnstileSecretEnv];
        if (secret) {
            const valid = await this.verifyTurnstile(secret, dto.captcha_token, ctx.ip);
            if (!valid)
                throw new common_1.ForbiddenException('No pudimos verificar que eres una persona. Recarga la página e intenta de nuevo.');
        }
        const note = this.buildNote(dto);
        const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        let lead = await this.leadRepo.findOne({
            where: { tenant_id: form.tenantId, email, created_at: (0, typeorm_2.MoreThan)(since) },
            order: { id: 'DESC' },
        });
        if (!lead) {
            const status = (await this.statusRepo.findOneBy({ code: 'new' })) ?? (await this.statusRepo.findOne({ where: {} }));
            const { name, lastname } = (0, public_lead_guards_util_1.splitFullName)(dto.name);
            const phone = (0, public_lead_guards_util_1.normalizePhone)(dto.phone);
            lead = await this.leadRepo.save(this.leadRepo.create({
                tenant: { id: form.tenantId },
                tenant_id: form.tenantId,
                status: status ?? undefined,
                name,
                lastname,
                email,
                phone: phone.phone,
                phone_code: phone.code,
                phone_country: phone.country,
                source: form.source,
                company_name: dto.company || undefined,
            }));
        }
        await this.activityRepo.save(this.activityRepo.create({
            lead_id: lead.id,
            tenant_id: form.tenantId,
            type: lead_activity_entity_1.ActivityType.NOTE,
            status: lead_activity_entity_1.ActivityStatus.COMPLETED,
            title: 'Mensaje desde el sitio web',
            description: note,
            activity_date: new Date(),
            outcome: 'web_form',
        }));
        this.logger.log(`Lead del sitio · ${form.key} · lead ${lead.id}`);
        return { ok: true };
    }
    buildNote(dto) {
        const lines = [dto.message];
        if (dto.interest)
            lines.push(`Interés: ${dto.interest}`);
        if (dto.company)
            lines.push(`Empresa: ${dto.company}`);
        if (dto.phone)
            lines.push(`Teléfono: ${dto.phone}`);
        if (dto.page)
            lines.push(`Página: ${dto.page}`);
        return lines.join('\n');
    }
    async verifyTurnstile(secret, token, ip) {
        if (!token)
            return false;
        try {
            const body = new URLSearchParams({ secret, response: token, remoteip: ip });
            const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
            const data = (await res.json());
            return data.success === true;
        }
        catch (error) {
            this.logger.error(`Turnstile no respondió: ${error.message}`);
            return false;
        }
    }
};
exports.PublicLeadsService = PublicLeadsService;
exports.PublicLeadsService = PublicLeadsService = PublicLeadsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(lead_entity_1.Lead)),
    __param(1, (0, typeorm_1.InjectRepository)(lead_status_entity_1.LeadStatus)),
    __param(2, (0, typeorm_1.InjectRepository)(lead_activity_entity_1.LeadActivity)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], PublicLeadsService);
//# sourceMappingURL=public-leads.service.js.map