import { BadGatewayException, BadRequestException, ForbiddenException, HttpException, Injectable, Logger } from '@nestjs/common';
import type Anthropic from '@anthropic-ai/sdk';
import { DataSource } from 'typeorm';
import { PermissionService } from '../../rbac/services/permission.service';
import { isSubmoduleEnabled } from '../../rbac/utils/tenant-submodule.util';
import type {
  AgentCaller,
  AgentCard,
  AgentHistoryItem,
  AgentPermission,
  AgentTool,
  AgentToolResult,
  AgentTurnResult,
} from '../agent.types';
import { AiClientService } from './ai-client.service';

/** Submódulo «Asistente IA» (hijo de Configuración): prende el asistente central y los agentes de pantalla. */
export const AI_ASSISTANT_SUBMODULE = 'ai_assistant';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_HISTORY = 20;
const MAX_TOOL_ROUNDS = 8;
const MAX_TOOL_RESULT = 30_000;

export interface AgentLoopRequest<Action> {
  tenantId: string;
  system: string;
  tools: Array<{ name: string; description: string; input_schema: Record<string, unknown> }>;
  message: string;
  history: AgentHistoryItem[];
  files?: Express.Multer.File[];
  effort?: 'low' | 'medium' | 'high';
  run: (name: string, input: Record<string, unknown>) => Promise<AgentToolResult<Action>>;
}

/**
 * Ciclo «pregunta → herramientas → respuesta» que comparten el asistente central y los agentes de cada pantalla.
 * El historial vive en la pantalla (solo texto); las fotos y PDF van solo en el mensaje en que se suben.
 */
@Injectable()
export class AgentLoopService {
  private readonly logger = new Logger(AgentLoopService.name);

  constructor(
    private readonly ai: AiClientService,
    private readonly permissions: PermissionService,
    private readonly dataSource: DataSource,
  ) {}

  async ensureEnabled(tenantId: string): Promise<void> {
    const enabled = await isSubmoduleEnabled((sql, params) => this.dataSource.query(sql, params), tenantId, AI_ASSISTANT_SUBMODULE);
    if (!enabled) throw new ForbiddenException('El Asistente IA no está activo para tu empresa.');
  }

  /** ¿El usuario tiene al menos uno de estos permisos? */
  async can(caller: AgentCaller, permissions: AgentPermission[]): Promise<boolean> {
    for (const permission of permissions) {
      try {
        if (await this.permissions.hasPermission(caller.userId, caller.tenantId, permission.entity, permission.action)) return true;
      } catch {
        // Sin permiso o sin contexto: se prueba el siguiente.
      }
    }
    return false;
  }

  async assertCan(caller: AgentCaller, permission: AgentPermission): Promise<void> {
    if (!(await this.can(caller, [permission]))) throw new ForbiddenException('No tienes permiso para hacer este cambio.');
  }

  /** Un mensaje a un agente de pantalla. La IA solo ve las herramientas que el usuario puede usar. */
  async turn<Context>(
    caller: AgentCaller,
    agent: { system: (toolNames: string[]) => string; tools: Array<AgentTool<Context>>; context: Context },
    input: { message: string; history: AgentHistoryItem[]; files?: Express.Multer.File[] },
  ): Promise<AgentTurnResult> {
    await this.ensureEnabled(caller.tenantId);
    const tools: Array<AgentTool<Context>> = [];
    // Sin permisos en la lista: el agente ya revisó el acceso completo antes de llegar aquí.
    for (const tool of agent.tools) if (!tool.permissions.length || (await this.can(caller, tool.permissions))) tools.push(tool);
    return this.run<AgentCard>({
      ...input,
      tenantId: caller.tenantId,
      system: agent.system(tools.map((tool) => tool.name)),
      tools: tools.map(({ name, description, input_schema }) => ({ name, description, input_schema })),
      effort: 'medium',
      run: async (name, args) => {
        const tool = tools.find((item) => item.name === name);
        if (!tool) return { content: { error: 'Herramienta no disponible para este usuario' } };
        try {
          return await tool.run(agent.context, args);
        } catch (error) {
          // Los mensajes propios ya están en español y sirven para que la IA corrija; lo demás no se expone.
          if (error instanceof HttpException && error.getStatus() < 500) return { content: { error: error.message } };
          this.logger.warn(`Herramienta ${name} falló: ${(error as Error)?.message}`);
          return { content: { error: 'No se pudo consultar. Intenta de otra forma.' } };
        }
      },
    });
  }

  async run<Action>(request: AgentLoopRequest<Action>): Promise<AgentTurnResult<Action>> {
    const messages = buildMessages(request);
    const { client, model, useFallback } = await this.ai.agentClient(request.tenantId);
    const actions: Action[] = [];
    const used: string[] = [];

    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      let response: Anthropic.Beta.BetaMessage;
      try {
        response = await client.beta.messages.create({
          model,
          max_tokens: 8000,
          ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
          // Reglas y herramientas no cambian entre vueltas: se cobran una vez y luego se leen de caché.
          system: [{ type: 'text', text: request.system, cache_control: { type: 'ephemeral' } }],
          output_config: { effort: request.effort ?? 'low' },
          ...(request.tools.length ? { tools: request.tools as Anthropic.Beta.BetaToolUnion[] } : {}),
          // En la última vuelta ya no consulta: contesta con lo que tiene.
          ...(request.tools.length && round === MAX_TOOL_ROUNDS ? { tool_choice: { type: 'none' as const } } : {}),
          messages,
        });
      } catch (error) {
        throw await this.ai.userError(error);
      }

      if (response.stop_reason === 'refusal') {
        return { reply: 'No puedo ayudarte con eso.', actions, tools_used: used };
      }
      const toolUses = response.content.filter((block): block is Anthropic.Beta.BetaToolUseBlock => block.type === 'tool_use');
      if (response.stop_reason !== 'tool_use' || !toolUses.length) {
        const reply = response.content
          .filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === 'text')
          .map((block) => block.text)
          .join('')
          .trim();
        if (!reply && !actions.length) throw new BadGatewayException('La IA no respondió. Intenta otra vez.');
        return { reply, actions, tools_used: used };
      }

      // La respuesta del modelo se regresa tal cual (incluye su razonamiento) y luego los resultados.
      messages.push({ role: 'assistant', content: response.content as Anthropic.Beta.BetaContentBlockParam[] });
      const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const use of toolUses) {
        used.push(use.name);
        const result = await request.run(use.name, (use.input ?? {}) as Record<string, unknown>);
        if (result.action) actions.push(result.action);
        results.push({ type: 'tool_result', tool_use_id: use.id, content: JSON.stringify(result.content).slice(0, MAX_TOOL_RESULT) });
      }
      messages.push({ role: 'user', content: results });
    }
    this.logger.warn('El asistente llegó al límite de vueltas con herramientas');
    return { reply: 'No terminé de revisar todo. Hazme la pregunta más concreta.', actions, tools_used: used };
  }
}

function buildMessages(request: Pick<AgentLoopRequest<unknown>, 'message' | 'history' | 'files'>): Anthropic.Beta.BetaMessageParam[] {
  const message = (request.message ?? '').trim().slice(0, 4000);
  const files = request.files ?? [];
  if (!message && !files.length) throw new BadRequestException('Escribe un mensaje');

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const file of files) {
    const type = String(file.mimetype || '').toLowerCase();
    if ((IMAGE_TYPES as readonly string[]).includes(type)) {
      if (file.buffer.length > MAX_IMAGE_BYTES) throw new BadRequestException(`La imagen ${file.originalname} pesa más de 5 MB`);
      content.push({
        type: 'image',
        source: { type: 'base64', media_type: type as (typeof IMAGE_TYPES)[number], data: file.buffer.toString('base64') },
      });
    } else if (type === 'application/pdf') {
      content.push({
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: file.buffer.toString('base64') },
        title: file.originalname,
      });
    } else {
      throw new BadRequestException('Solo fotos (JPG, PNG, WEBP) o PDF');
    }
  }
  content.push({ type: 'text', text: message || 'Revisa el archivo adjunto.' });

  const messages: Anthropic.Beta.BetaMessageParam[] = [];
  for (const item of (request.history ?? []).slice(-MAX_HISTORY)) {
    const text = String(item?.text ?? '').trim().slice(0, 4000);
    if (!text) continue;
    const role = item.role === 'assistant' ? 'assistant' : 'user';
    // Turnos alternados: se juntan mensajes seguidos del mismo rol.
    const last = messages[messages.length - 1];
    if (last && last.role === role && typeof last.content === 'string') last.content += `\n\n${text}`;
    else messages.push({ role, content: text });
  }
  if (messages.length && messages[0].role === 'assistant') messages.shift();
  if (messages.length && messages[messages.length - 1].role === 'user') {
    const prev = messages.pop()!;
    content.unshift({ type: 'text', text: String(prev.content) });
  }
  messages.push({ role: 'user', content });
  return messages;
}

const TIMEZONE = 'America/Tijuana';

/** Hoy en Tijuana (AAAA-MM-DD) y su día de la semana. */
export function todayInTijuana(): { date: string; weekday: string } {
  const now = new Date();
  return {
    date: new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now),
    weekday: new Intl.DateTimeFormat('es-MX', { timeZone: TIMEZONE, weekday: 'long' }).format(now),
  };
}
