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
var AgentLoopService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgentLoopService = exports.AI_ASSISTANT_SUBMODULE = void 0;
exports.todayInTijuana = todayInTijuana;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const permission_service_1 = require("../../rbac/services/permission.service");
const tenant_submodule_util_1 = require("../../rbac/utils/tenant-submodule.util");
const ai_client_service_1 = require("./ai-client.service");
exports.AI_ASSISTANT_SUBMODULE = 'ai_assistant';
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_HISTORY = 20;
const MAX_TOOL_ROUNDS = 8;
const MAX_TOOL_RESULT = 30_000;
let AgentLoopService = AgentLoopService_1 = class AgentLoopService {
    ai;
    permissions;
    dataSource;
    logger = new common_1.Logger(AgentLoopService_1.name);
    constructor(ai, permissions, dataSource) {
        this.ai = ai;
        this.permissions = permissions;
        this.dataSource = dataSource;
    }
    async ensureEnabled(tenantId) {
        const enabled = await (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.dataSource.query(sql, params), tenantId, exports.AI_ASSISTANT_SUBMODULE);
        if (!enabled)
            throw new common_1.ForbiddenException('El Asistente IA no está activo para tu empresa.');
    }
    async can(caller, permissions) {
        for (const permission of permissions) {
            try {
                if (await this.permissions.hasPermission(caller.userId, caller.tenantId, permission.entity, permission.action))
                    return true;
            }
            catch {
            }
        }
        return false;
    }
    async assertCan(caller, permission) {
        if (!(await this.can(caller, [permission])))
            throw new common_1.ForbiddenException('No tienes permiso para hacer este cambio.');
    }
    async turn(caller, agent, input) {
        await this.ensureEnabled(caller.tenantId);
        const tools = [];
        for (const tool of agent.tools)
            if (!tool.permissions.length || (await this.can(caller, tool.permissions)))
                tools.push(tool);
        return this.run({
            ...input,
            tenantId: caller.tenantId,
            system: agent.system(tools.map((tool) => tool.name)),
            tools: tools.map(({ name, description, input_schema }) => ({ name, description, input_schema })),
            effort: 'medium',
            run: async (name, args) => {
                const tool = tools.find((item) => item.name === name);
                if (!tool)
                    return { content: { error: 'Herramienta no disponible para este usuario' } };
                try {
                    return await tool.run(agent.context, args);
                }
                catch (error) {
                    if (error instanceof common_1.HttpException && error.getStatus() < 500)
                        return { content: { error: error.message } };
                    this.logger.warn(`Herramienta ${name} falló: ${error?.message}`);
                    return { content: { error: 'No se pudo consultar. Intenta de otra forma.' } };
                }
            },
        });
    }
    async run(request) {
        const messages = buildMessages(request);
        const { client, model, useFallback } = await this.ai.agentClient(request.tenantId);
        const actions = [];
        const used = [];
        for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
            let response;
            try {
                response = await client.beta.messages.create({
                    model,
                    max_tokens: 8000,
                    ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}),
                    system: [{ type: 'text', text: request.system, cache_control: { type: 'ephemeral' } }],
                    output_config: { effort: request.effort ?? 'low' },
                    ...(request.tools.length ? { tools: request.tools } : {}),
                    ...(request.tools.length && round === MAX_TOOL_ROUNDS ? { tool_choice: { type: 'none' } } : {}),
                    messages,
                });
            }
            catch (error) {
                throw await this.ai.userError(error);
            }
            if (response.stop_reason === 'refusal') {
                return { reply: 'No puedo ayudarte con eso.', actions, tools_used: used };
            }
            const toolUses = response.content.filter((block) => block.type === 'tool_use');
            if (response.stop_reason !== 'tool_use' || !toolUses.length) {
                const reply = response.content
                    .filter((block) => block.type === 'text')
                    .map((block) => block.text)
                    .join('')
                    .trim();
                if (!reply && !actions.length)
                    throw new common_1.BadGatewayException('La IA no respondió. Intenta otra vez.');
                return { reply, actions, tools_used: used };
            }
            messages.push({ role: 'assistant', content: response.content });
            const results = [];
            for (const use of toolUses) {
                used.push(use.name);
                const result = await request.run(use.name, (use.input ?? {}));
                if (result.action)
                    actions.push(result.action);
                results.push({ type: 'tool_result', tool_use_id: use.id, content: JSON.stringify(result.content).slice(0, MAX_TOOL_RESULT) });
            }
            messages.push({ role: 'user', content: results });
        }
        this.logger.warn('El asistente llegó al límite de vueltas con herramientas');
        return { reply: 'No terminé de revisar todo. Hazme la pregunta más concreta.', actions, tools_used: used };
    }
};
exports.AgentLoopService = AgentLoopService;
exports.AgentLoopService = AgentLoopService = AgentLoopService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_client_service_1.AiClientService,
        permission_service_1.PermissionService,
        typeorm_1.DataSource])
], AgentLoopService);
function buildMessages(request) {
    const message = (request.message ?? '').trim().slice(0, 4000);
    const files = request.files ?? [];
    if (!message && !files.length)
        throw new common_1.BadRequestException('Escribe un mensaje');
    const content = [];
    for (const file of files) {
        const type = String(file.mimetype || '').toLowerCase();
        if (IMAGE_TYPES.includes(type)) {
            if (file.buffer.length > MAX_IMAGE_BYTES)
                throw new common_1.BadRequestException(`La imagen ${file.originalname} pesa más de 5 MB`);
            content.push({
                type: 'image',
                source: { type: 'base64', media_type: type, data: file.buffer.toString('base64') },
            });
        }
        else if (type === 'application/pdf') {
            content.push({
                type: 'document',
                source: { type: 'base64', media_type: 'application/pdf', data: file.buffer.toString('base64') },
                title: file.originalname,
            });
        }
        else {
            throw new common_1.BadRequestException('Solo fotos (JPG, PNG, WEBP) o PDF');
        }
    }
    content.push({ type: 'text', text: message || 'Revisa el archivo adjunto.' });
    const messages = [];
    for (const item of (request.history ?? []).slice(-MAX_HISTORY)) {
        const text = String(item?.text ?? '').trim().slice(0, 4000);
        if (!text)
            continue;
        const role = item.role === 'assistant' ? 'assistant' : 'user';
        const last = messages[messages.length - 1];
        if (last && last.role === role && typeof last.content === 'string')
            last.content += `\n\n${text}`;
        else
            messages.push({ role, content: text });
    }
    if (messages.length && messages[0].role === 'assistant')
        messages.shift();
    if (messages.length && messages[messages.length - 1].role === 'user') {
        const prev = messages.pop();
        content.unshift({ type: 'text', text: String(prev.content) });
    }
    messages.push({ role: 'user', content });
    return messages;
}
const TIMEZONE = 'America/Tijuana';
function todayInTijuana() {
    const now = new Date();
    return {
        date: new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now),
        weekday: new Intl.DateTimeFormat('es-MX', { timeZone: TIMEZONE, weekday: 'long' }).format(now),
    };
}
//# sourceMappingURL=agent-loop.service.js.map