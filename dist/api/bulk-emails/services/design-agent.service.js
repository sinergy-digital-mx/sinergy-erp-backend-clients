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
exports.DesignAgentService = void 0;
exports.renameImages = renameImages;
const common_1 = require("@nestjs/common");
const ai_client_service_1 = require("../../ai/services/ai-client.service");
const campaign_design_util_1 = require("../utils/campaign-design.util");
const design_agent_prompts_1 = require("../utils/design-agent.prompts");
const bulk_email_settings_service_1 = require("./bulk-email-settings.service");
const HISTORY_ITEMS = 16;
let DesignAgentService = class DesignAgentService {
    ai;
    settings;
    constructor(ai, settings) {
        this.ai = ai;
        this.settings = settings;
    }
    async turn(tenantId, dto) {
        const message = dto.message.trim();
        if (!message && !dto.attached.length)
            throw new common_1.BadRequestException('Escribe cómo quieres el correo');
        const current = dto.design ? (0, campaign_design_util_1.normalizeDesign)(dto.design) : null;
        const ids = [...new Set([...(0, campaign_design_util_1.designImageIds)(current), ...dto.images, ...dto.attached])];
        await this.settings.requireImages(tenantId, ids);
        const names = new Map(ids.map((id, index) => [id, `img${index + 1}`]));
        const content = [];
        for (const id of dto.attached) {
            const file = await this.settings.readImage(id);
            content.push({ type: 'text', text: `Imagen ${names.get(id)}:` });
            content.push({ type: 'image', mediaType: file.type, data: file.buffer.toString('base64') });
        }
        const settings = await this.settings.find(tenantId);
        content.push({
            type: 'text',
            text: [
                `Empresa: ${settings.company_name || 'sin nombre'}. Color: ${settings.color}. ${settings.logo_id ? 'Tiene logo.' : 'No tiene logo: el encabezado muestra su nombre.'}`,
                `Hoy es ${new Date().toLocaleDateString('es-MX', { dateStyle: 'full', timeZone: 'America/Tijuana' })}.`,
                `Fotos disponibles: ${ids.length ? [...names.values()].join(', ') : 'ninguna'}.`,
                `Correo actual: ${JSON.stringify({ name: dto.name, subject: dto.subject, preheader: dto.preheader, design: renameImages(current, names) })}`,
                dto.history.length &&
                    `Conversación hasta ahora:\n${dto.history
                        .slice(-HISTORY_ITEMS)
                        .map((item) => `${item.role === 'user' ? 'Persona' : 'Tú'}: ${item.text}`)
                        .join('\n')}`,
                `Mensaje de la persona: ${message || 'Usa la imagen que adjunté.'}`,
            ]
                .filter(Boolean)
                .join('\n\n'),
        });
        const answer = await this.ai.structured(tenantId, {
            system: design_agent_prompts_1.DESIGN_SYSTEM,
            content,
            schema: design_agent_prompts_1.DESIGN_SCHEMA,
            effort: 'medium',
            maxTokens: 16_000,
            timeoutMs: 180_000,
            refusalMessage: 'La IA no pudo hacer este correo. Descríbelo de otra forma.',
        });
        const byName = new Map([...names].map(([id, name]) => [name, id]));
        const design = answer.design ? (0, campaign_design_util_1.normalizeDesign)(renameImages(answer.design, byName)) : null;
        return {
            reply: String(answer.reply ?? '').trim() || 'Listo. Revisa cómo quedó.',
            name: line(answer.name, 150) || dto.name,
            subject: line(answer.subject, 200) || dto.subject,
            preheader: line(answer.preheader, 200) || dto.preheader,
            design: design?.blocks.length ? design : null,
        };
    }
};
exports.DesignAgentService = DesignAgentService;
exports.DesignAgentService = DesignAgentService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_client_service_1.AiClientService,
        bulk_email_settings_service_1.BulkEmailSettingsService])
], DesignAgentService);
const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
function renameImages(value, names) {
    return value ? JSON.parse(JSON.stringify(value), (key, item) => (key === 'image_id' ? (names.get(item) ?? '') : item)) : null;
}
//# sourceMappingURL=design-agent.service.js.map