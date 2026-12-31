import { BadRequestException, Injectable } from '@nestjs/common';
import type { CampaignDesign } from '../../../entities/bulk-emails/campaign-design.types';
import { AiClientService, AiContentBlock, AiImageMediaType } from '../../ai/services/ai-client.service';
import type { DesignTurnDto } from '../dto/bulk-emails.dto';
import { designImageIds, normalizeDesign } from '../utils/campaign-design.util';
import { DESIGN_SCHEMA, DESIGN_SYSTEM } from '../utils/design-agent.prompts';
import { BulkEmailSettingsService } from './bulk-email-settings.service';

const HISTORY_ITEMS = 16;

interface DesignAnswer {
  reply: string;
  name: string;
  subject: string;
  preheader: string;
  design: unknown;
}

/** Agente que diseña el correo con lo que pide la persona. No guarda nada: la pantalla aplica el resultado al borrador. */
@Injectable()
export class DesignAgentService {
  constructor(
    private readonly ai: AiClientService,
    private readonly settings: BulkEmailSettingsService,
  ) {}

  async turn(tenantId: string, dto: DesignTurnDto) {
    const message = dto.message.trim();
    if (!message && !dto.attached.length) throw new BadRequestException('Escribe cómo quieres el correo');
    const current = dto.design ? normalizeDesign(dto.design) : null;
    const ids = [...new Set([...designImageIds(current), ...dto.images, ...dto.attached])];
    await this.settings.requireImages(tenantId, ids);
    // La IA maneja nombres cortos: un identificador largo se copia mal y gasta de más.
    const names = new Map(ids.map((id, index) => [id, `img${index + 1}`]));

    const content: AiContentBlock[] = [];
    for (const id of dto.attached) {
      const file = await this.settings.readImage(id);
      content.push({ type: 'text', text: `Imagen ${names.get(id)}:` });
      content.push({ type: 'image', mediaType: file.type as AiImageMediaType, data: file.buffer.toString('base64') });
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

    const answer = await this.ai.structured<DesignAnswer>(tenantId, {
      system: DESIGN_SYSTEM,
      content,
      schema: DESIGN_SCHEMA,
      effort: 'medium',
      maxTokens: 16_000,
      timeoutMs: 180_000,
      refusalMessage: 'La IA no pudo hacer este correo. Descríbelo de otra forma.',
    });
    const byName = new Map([...names].map(([id, name]) => [name, id]));
    const design = answer.design ? normalizeDesign(renameImages(answer.design, byName)) : null;
    return {
      reply: String(answer.reply ?? '').trim() || 'Listo. Revisa cómo quedó.',
      name: line(answer.name, 150) || dto.name,
      subject: line(answer.subject, 200) || dto.subject,
      preheader: line(answer.preheader, 200) || dto.preheader,
      design: design?.blocks.length ? design : null,
    };
  }
}

const line = (value: unknown, max: number) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Cambia cada `image_id` por su otro nombre; el que no se conoce queda vacío. */
export function renameImages<T>(value: T | CampaignDesign | null, names: Map<string, string>): unknown {
  return value ? JSON.parse(JSON.stringify(value), (key, item) => (key === 'image_id' ? (names.get(item) ?? '') : item)) : null;
}
