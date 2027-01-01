import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type Anthropic from '@anthropic-ai/sdk';
import { ActiveAiConfig, AiSettingsService } from './ai-settings.service';

export type AiImageMediaType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';

export interface AiImageExtractionRequest {
  imageBase64: string;
  mediaType: AiImageMediaType;
  instructions: string;
  /** JSON Schema de la respuesta (structured outputs). */
  schema: Record<string, unknown>;
}

export type AiContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; mediaType: AiImageMediaType; data: string }
  /** PDF en base64 (la IA lo lee completo: texto e imágenes de cada página). */
  | { type: 'document'; data: string; title?: string };

export interface AiStructuredRequest {
  system?: string;
  content: AiContentBlock[];
  /** JSON Schema de la respuesta. */
  schema: Record<string, unknown>;
  maxTokens?: number;
  effort?: 'low' | 'medium' | 'high';
  refusalMessage?: string;
  /** Espera máxima en ms, para respuestas largas. */
  timeoutMs?: number;
}

/** Modelos con respaldo automático del servidor si el modelo principal rechaza la solicitud. */
const SERVER_FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5']);

/**
 * Llama al proveedor de IA de la organización. Cada proveedor nuevo agrega su rama aquí.
 * El SDK se carga al usarse: si faltara en el servidor, falla solo la función de IA.
 */
@Injectable()
export class AiClientService {
  private readonly logger = new Logger(AiClientService.name);

  constructor(private readonly settings: AiSettingsService) {}

  /** Valida la llave y el acceso al modelo sin gastar tokens. */
  async testConnection(tenantId: string): Promise<{ ok: true; model: string }> {
    const config = await this.settings.requireActive(tenantId);
    if (config.provider !== 'anthropic') throw new BadRequestException('Proveedor de IA no soportado');
    const client = await this.anthropicClient(config);
    try {
      await client.models.retrieve(config.model);
    } catch (error) {
      throw await this.toUserError(error);
    }
    await this.settings.markTested(tenantId);
    return { ok: true, model: config.model };
  }

  /** Lee una imagen y devuelve el JSON que pide `schema`. */
  async extractFromImage<T>(tenantId: string, request: AiImageExtractionRequest): Promise<T> {
    return this.structured<T>(tenantId, {
      content: [
        { type: 'image', mediaType: request.mediaType, data: request.imageBase64 },
        { type: 'text', text: request.instructions },
      ],
      schema: request.schema,
      refusalMessage: 'La IA no pudo leer esta imagen. Llena los datos a mano.',
    });
  }

  /**
   * Una vuelta a la IA con texto e imágenes; la respuesta sale como el JSON de `schema`
   * (structured outputs). `system` lleva las reglas fijas de la función.
   */
  async structured<T>(tenantId: string, request: AiStructuredRequest): Promise<T> {
    const config = await this.settings.requireActive(tenantId);
    if (config.provider !== 'anthropic') throw new BadRequestException('Proveedor de IA no soportado');
    const client = await this.anthropicClient(config);
    const useFallback = SERVER_FALLBACK_MODELS.has(config.model);

    const content = request.content.map((block) => {
      if (block.type === 'image') {
        return {
          type: 'image' as const,
          source: { type: 'base64' as const, media_type: block.mediaType, data: block.data },
        };
      }
      if (block.type === 'document') {
        return {
          type: 'document' as const,
          source: { type: 'base64' as const, media_type: 'application/pdf' as const, data: block.data },
          ...(block.title ? { title: block.title } : {}),
        };
      }
      return { type: 'text' as const, text: block.text };
    });

    let response: Anthropic.Beta.BetaMessage;
    try {
      response = await client.beta.messages.create({
        model: config.model,
        max_tokens: request.maxTokens ?? 8000,
        ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
        ...(request.system ? { system: request.system } : {}),
        output_config: {
          effort: request.effort ?? 'low',
          format: { type: 'json_schema', schema: request.schema },
        },
        messages: [{ role: 'user', content }],
      }, request.timeoutMs ? { timeout: request.timeoutMs } : undefined);
    } catch (error) {
      throw await this.toUserError(error);
    }

    if (response.stop_reason === 'refusal') {
      throw new BadRequestException(request.refusalMessage ?? 'La IA no pudo atender esta solicitud.');
    }
    if (response.stop_reason === 'max_tokens') {
      throw new BadGatewayException('La IA no terminó de responder. Intenta con menos información.');
    }
    const text = response.content
      .filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('');
    try {
      return JSON.parse(text) as T;
    } catch {
      this.logger.warn(`Respuesta de IA no es JSON (stop_reason=${response.stop_reason})`);
      throw new BadGatewayException('La IA respondió algo que no se pudo leer. Intenta otra vez.');
    }
  }

  /**
   * Cliente del proveedor para un ciclo con herramientas (Asistente IA).
   * Devuelve también el modelo de la organización y si usa respaldo del servidor.
   */
  async agentClient(tenantId: string): Promise<{ client: Anthropic; model: string; useFallback: boolean }> {
    const config = await this.settings.requireActive(tenantId);
    if (config.provider !== 'anthropic') throw new BadRequestException('Proveedor de IA no soportado');
    const client = await this.anthropicClient(config);
    return { client, model: config.model, useFallback: SERVER_FALLBACK_MODELS.has(config.model) };
  }

  /** Error del proveedor → mensaje para el usuario. */
  userError(error: unknown): Promise<Error> {
    return this.toUserError(error);
  }

  private async anthropicClient(config: ActiveAiConfig): Promise<Anthropic> {
    const sdk = await this.loadSdk();
    return new sdk.default({ apiKey: config.apiKey, maxRetries: 2, timeout: 90_000 });
  }

  private async loadSdk(): Promise<{ default: typeof Anthropic }> {
    try {
      // require al usarse (no import estático): si el paquete faltara, el servidor arranca igual.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('@anthropic-ai/sdk') as { default: typeof Anthropic };
    } catch {
      throw new ServiceUnavailableException('La IA no está disponible en el servidor. Avisa a soporte.');
    }
  }

  /** Errores del proveedor → mensajes para el usuario (sin exponer la llave). */
  private async toUserError(error: unknown): Promise<Error> {
    const sdk = await this.loadSdk();
    const Sdk = sdk.default;
    if (error instanceof Sdk.AuthenticationError) {
      return new BadRequestException('La API key de IA no es válida. Revísala en Configuración › Inteligencia artificial.');
    }
    if (error instanceof Sdk.PermissionDeniedError) {
      return new BadRequestException('La API key no tiene permiso para usar este modelo.');
    }
    if (error instanceof Sdk.NotFoundError) {
      return new BadRequestException('El modelo de IA elegido no está disponible para esta llave.');
    }
    if (error instanceof Sdk.RateLimitError) {
      return new ServiceUnavailableException('La IA está ocupada o se acabó el saldo de la cuenta. Intenta en un momento.');
    }
    if (error instanceof Sdk.BadRequestError) {
      const message = String((error as { message?: string }).message ?? '');
      if (/credit|balance|billing/i.test(message)) {
        return new BadRequestException('La cuenta de IA no tiene saldo. Recárgala en console.anthropic.com.');
      }
      this.logger.warn(`Solicitud a IA rechazada: ${message}`);
      if (/image|pdf|document/i.test(message)) {
        return new BadRequestException('La IA no aceptó el archivo. Súbelo otra vez como JPG, PNG o PDF de menos de 5 MB.');
      }
      // No es culpa del archivo ni del usuario: la solicitud salió mal armada.
      return new BadGatewayException('La IA rechazó la solicitud por un error del sistema. Avisa a soporte.');
    }
    if (error instanceof Sdk.APIConnectionError) {
      return new ServiceUnavailableException('No se pudo conectar con la IA. Intenta otra vez.');
    }
    if (error instanceof Sdk.APIError) {
      this.logger.warn(`Error de IA ${error.status}: ${error.message}`);
      return new BadGatewayException('La IA tuvo un error. Intenta otra vez.');
    }
    return error instanceof Error ? error : new BadGatewayException('La IA tuvo un error. Intenta otra vez.');
  }
}
