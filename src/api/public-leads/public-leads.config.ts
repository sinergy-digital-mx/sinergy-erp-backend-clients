import { VEXIA_TENANT_ID } from '../service-subscriptions/service-subscription.constants';

/**
 * Formularios públicos que pueden crear leads.
 * La empresa destino se fija aquí, en el servidor: quien envía el formulario no puede elegirla.
 * Los dominios permitidos se leen de variables de entorno para no tocar código al cambiar de dominio.
 */
export interface PublicLeadForm {
  /** Clave pública que manda el sitio (no es secreta; solo identifica el formulario). */
  key: string;
  tenantId: string;
  source: string;
  /** Variable de entorno con los dominios permitidos, separados por coma. */
  originsEnv: string;
  /** Variable de entorno con el secreto de Cloudflare Turnstile (opcional). */
  turnstileSecretEnv: string;
}

export const PUBLIC_LEAD_FORMS: PublicLeadForm[] = [
  {
    key: 'vexia-site',
    tenantId: VEXIA_TENANT_ID,
    source: 'Sitio web Vexia',
    originsEnv: 'PUBLIC_LEADS_VEXIA_ORIGINS',
    turnstileSecretEnv: 'PUBLIC_LEADS_VEXIA_TURNSTILE_SECRET',
  },
];

export const findPublicLeadForm = (key: string | undefined): PublicLeadForm | undefined =>
  PUBLIC_LEAD_FORMS.find((form) => form.key === key);

export const allowedOriginsFor = (form: PublicLeadForm): string[] =>
  (process.env[form.originsEnv] ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

/** Todos los dominios de formularios públicos, para la lista de CORS. */
export const allPublicLeadOrigins = (): string[] =>
  PUBLIC_LEAD_FORMS.flatMap((form) => allowedOriginsFor(form));

/** Límites de envío. */
export const PUBLIC_LEAD_LIMITS = {
  perIpWindowMs: 10 * 60 * 1000,
  perIpMax: 5,
  perIpDailyMax: 20,
  perEmailDailyMax: 3,
  /** Menos tiempo que esto entre abrir y enviar el formulario se trata como bot. */
  minFillMs: 3000,
  /** Un formulario abierto hace más de esto ya no se acepta. */
  maxFillMs: 24 * 60 * 60 * 1000,
  maxLinksInMessage: 2,
};
