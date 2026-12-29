import { BadRequestException } from '@nestjs/common';
import { ClassConstructor, plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import type { AgentCaller, AgentHistoryItem } from '../agent.types';

/** Historial que manda la pantalla; si no es un JSON válido se ignora. */
export function parseHistory(raw: string | undefined): AgentHistoryItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AgentHistoryItem[]) : [];
  } catch {
    return [];
  }
}

/** Valida con su DTO lo que llega dentro de una tarjeta: viene de la pantalla, no se confía en ello. */
export async function parsePayload<T extends object>(type: ClassConstructor<T>, payload: Record<string, unknown>): Promise<T> {
  const dto = plainToInstance(type, payload);
  const errors = await validate(dto, { whitelist: true });
  if (errors.length) throw new BadRequestException(firstMessage(errors) ?? 'Los datos de la tarjeta no son válidos');
  return dto;
}

function firstMessage(errors: ValidationError[]): string | undefined {
  for (const error of errors) {
    const message = Object.values(error.constraints ?? {})[0] ?? firstMessage(error.children ?? []);
    if (message) return message;
  }
  return undefined;
}

/** Minúsculas y sin acentos, para comparar lo que escribe la persona con el catálogo. */
export const normalizeText = (value: unknown): string =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** ¿El texto contiene todas las palabras buscadas? Sin búsqueda, siempre coincide. */
export function matchesWords(text: string, search: string): boolean {
  const target = normalizeText(text);
  return normalizeText(search)
    .split(' ')
    .filter(Boolean)
    .every((word) => target.includes(word));
}

export const textInput = (value: unknown, max = 200): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim().slice(0, max) : '';

export const numberInput = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** Usuario del JWT. */
export const callerFrom = (user: Record<string, any>): AgentCaller => ({
  tenantId: user.tenant_id ?? user.tenantId,
  userId: user.user_id ?? user.id,
  name: [user.first_name, user.last_name].filter(Boolean).join(' '),
});
