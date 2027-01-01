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
var AiClientService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiClientService = void 0;
const common_1 = require("@nestjs/common");
const ai_settings_service_1 = require("./ai-settings.service");
const SERVER_FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5']);
let AiClientService = AiClientService_1 = class AiClientService {
    settings;
    logger = new common_1.Logger(AiClientService_1.name);
    constructor(settings) {
        this.settings = settings;
    }
    async testConnection(tenantId) {
        const config = await this.settings.requireActive(tenantId);
        if (config.provider !== 'anthropic')
            throw new common_1.BadRequestException('Proveedor de IA no soportado');
        const client = await this.anthropicClient(config);
        try {
            await client.models.retrieve(config.model);
        }
        catch (error) {
            throw await this.toUserError(error);
        }
        await this.settings.markTested(tenantId);
        return { ok: true, model: config.model };
    }
    async extractFromImage(tenantId, request) {
        return this.structured(tenantId, {
            content: [
                { type: 'image', mediaType: request.mediaType, data: request.imageBase64 },
                { type: 'text', text: request.instructions },
            ],
            schema: request.schema,
            refusalMessage: 'La IA no pudo leer esta imagen. Llena los datos a mano.',
        });
    }
    async structured(tenantId, request) {
        const config = await this.settings.requireActive(tenantId);
        if (config.provider !== 'anthropic')
            throw new common_1.BadRequestException('Proveedor de IA no soportado');
        const client = await this.anthropicClient(config);
        const useFallback = SERVER_FALLBACK_MODELS.has(config.model);
        const content = request.content.map((block) => {
            if (block.type === 'image') {
                return {
                    type: 'image',
                    source: { type: 'base64', media_type: block.mediaType, data: block.data },
                };
            }
            if (block.type === 'document') {
                return {
                    type: 'document',
                    source: { type: 'base64', media_type: 'application/pdf', data: block.data },
                    ...(block.title ? { title: block.title } : {}),
                };
            }
            return { type: 'text', text: block.text };
        });
        let response;
        try {
            response = await client.beta.messages.create({
                model: config.model,
                max_tokens: request.maxTokens ?? 8000,
                ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}),
                ...(request.system ? { system: request.system } : {}),
                output_config: {
                    effort: request.effort ?? 'low',
                    format: { type: 'json_schema', schema: request.schema },
                },
                messages: [{ role: 'user', content }],
            }, request.timeoutMs ? { timeout: request.timeoutMs } : undefined);
        }
        catch (error) {
            throw await this.toUserError(error);
        }
        if (response.stop_reason === 'refusal') {
            throw new common_1.BadRequestException(request.refusalMessage ?? 'La IA no pudo atender esta solicitud.');
        }
        if (response.stop_reason === 'max_tokens') {
            throw new common_1.BadGatewayException('La IA no terminó de responder. Intenta con menos información.');
        }
        const text = response.content
            .filter((block) => block.type === 'text')
            .map((block) => block.text)
            .join('');
        try {
            return JSON.parse(text);
        }
        catch {
            this.logger.warn(`Respuesta de IA no es JSON (stop_reason=${response.stop_reason})`);
            throw new common_1.BadGatewayException('La IA respondió algo que no se pudo leer. Intenta otra vez.');
        }
    }
    async agentClient(tenantId) {
        const config = await this.settings.requireActive(tenantId);
        if (config.provider !== 'anthropic')
            throw new common_1.BadRequestException('Proveedor de IA no soportado');
        const client = await this.anthropicClient(config);
        return { client, model: config.model, useFallback: SERVER_FALLBACK_MODELS.has(config.model) };
    }
    userError(error) {
        return this.toUserError(error);
    }
    async anthropicClient(config) {
        const sdk = await this.loadSdk();
        return new sdk.default({ apiKey: config.apiKey, maxRetries: 2, timeout: 90_000 });
    }
    async loadSdk() {
        try {
            return require('@anthropic-ai/sdk');
        }
        catch {
            throw new common_1.ServiceUnavailableException('La IA no está disponible en el servidor. Avisa a soporte.');
        }
    }
    async toUserError(error) {
        const sdk = await this.loadSdk();
        const Sdk = sdk.default;
        if (error instanceof Sdk.AuthenticationError) {
            return new common_1.BadRequestException('La API key de IA no es válida. Revísala en Configuración › Inteligencia artificial.');
        }
        if (error instanceof Sdk.PermissionDeniedError) {
            return new common_1.BadRequestException('La API key no tiene permiso para usar este modelo.');
        }
        if (error instanceof Sdk.NotFoundError) {
            return new common_1.BadRequestException('El modelo de IA elegido no está disponible para esta llave.');
        }
        if (error instanceof Sdk.RateLimitError) {
            return new common_1.ServiceUnavailableException('La IA está ocupada o se acabó el saldo de la cuenta. Intenta en un momento.');
        }
        if (error instanceof Sdk.BadRequestError) {
            const message = String(error.message ?? '');
            if (/credit|balance|billing/i.test(message)) {
                return new common_1.BadRequestException('La cuenta de IA no tiene saldo. Recárgala en console.anthropic.com.');
            }
            this.logger.warn(`Solicitud a IA rechazada: ${message}`);
            if (/image|pdf|document/i.test(message)) {
                return new common_1.BadRequestException('La IA no aceptó el archivo. Súbelo otra vez como JPG, PNG o PDF de menos de 5 MB.');
            }
            return new common_1.BadGatewayException('La IA rechazó la solicitud por un error del sistema. Avisa a soporte.');
        }
        if (error instanceof Sdk.APIConnectionError) {
            return new common_1.ServiceUnavailableException('No se pudo conectar con la IA. Intenta otra vez.');
        }
        if (error instanceof Sdk.APIError) {
            this.logger.warn(`Error de IA ${error.status}: ${error.message}`);
            return new common_1.BadGatewayException('La IA tuvo un error. Intenta otra vez.');
        }
        return error instanceof Error ? error : new common_1.BadGatewayException('La IA tuvo un error. Intenta otra vez.');
    }
};
exports.AiClientService = AiClientService;
exports.AiClientService = AiClientService = AiClientService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_settings_service_1.AiSettingsService])
], AiClientService);
//# sourceMappingURL=ai-client.service.js.map