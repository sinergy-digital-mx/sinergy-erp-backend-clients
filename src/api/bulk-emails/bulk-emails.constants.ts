/** Dirección pública de la API: va en las ligas de baja, las imágenes y el aviso de entregas. */
export const publicApiBase = (): string =>
  (process.env.PUBLIC_API_BASE_URL?.trim() || 'https://sapi.sinergydigital.mx').replace(/\/+$/, '') +
  '/api/public/bulk-emails';

export const RESEND_API = 'https://api.resend.com';
/** Máximo de Resend por llamada. */
export const BATCH_SIZE = 100;
export const BATCHES_PER_TICK = 5;
export const MAX_RECIPIENTS = 20_000;
export const MAX_ATTEMPTS = 10;
/** Resend recuerda la llave de un lote 24 horas; después reintentar podría duplicar. */
export const BATCH_RETRY_HOURS = 23;
export const EMAIL_PATTERN = /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/;

/** Resend suspende arriba de 4% de rebotes y 0.08% de quejas. Se frena antes. */
export const BOUNCE_LIMIT = { minSent: 50, rate: 0.04 };
export const COMPLAINT_LIMIT = { count: 2, rate: 0.0008 };

export const TRACKED_EVENTS = [
  'email.delivered',
  'email.opened',
  'email.clicked',
  'email.bounced',
  'email.complained',
  'email.failed',
  'email.suppressed',
];
