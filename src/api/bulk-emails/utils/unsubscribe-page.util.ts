import { escapeHtml } from './campaign-html.util';

interface PageInput {
  state: 'ask' | 'done' | 'back' | 'test' | 'missing';
  email?: string;
  company?: string;
  color?: string;
}

/** Página pública de baja. Abrir la liga no da de baja: los antivirus abren todas las ligas de un correo. */
export function unsubscribePage({ state, email = '', company = '', color = '#1f2937' }: PageInput): string {
  const accent = /^#[0-9a-f]{6}$/i.test(color) ? color : '#1f2937';
  const from = company ? ` de ${escapeHtml(company)}` : '';
  const button = (label: string, action: string) =>
    `<form method="post"><input type="hidden" name="action" value="${action}"><button type="submit">${label}</button></form>`;
  const content: Record<PageInput['state'], [string, string, string]> = {
    ask: ['¿Dejar de recibir correos?', `Ya no te llegarán los correos informativos${from} a <strong>${escapeHtml(email)}</strong>.`, button('Dejar de recibirlos', 'out')],
    done: ['Listo, ya no te escribiremos', `Quitamos <strong>${escapeHtml(email)}</strong> de los correos informativos${from}. ¿Fue un error?`, button('Volver a recibirlos', 'back')],
    back: ['Volverás a recibir correos', `<strong>${escapeHtml(email)}</strong> está otra vez en la lista${from}.`, ''],
    test: ['Este es un correo de prueba', 'En el correo real, aquí la persona se da de baja.', ''],
    missing: ['Esta liga ya no sirve', 'Responde al correo que recibiste y pide que te den de baja.', ''],
  };
  const [title, text, action] = content[state];
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3f4f6;font:16px/1.55 system-ui,-apple-system,'Segoe UI',Arial,sans-serif;color:#374151}main{box-sizing:border-box;width:min(440px,calc(100% - 32px));padding:32px 28px;border-radius:14px;background:#fff;text-align:center}h1{margin:0 0 10px;font-size:22px;line-height:1.3;color:#111827}p{margin:0 0 22px;overflow-wrap:anywhere}p:last-child,form{margin-bottom:0}button{min-height:46px;padding:0 24px;border:0;border-radius:8px;background:${accent};color:#fff;font:inherit;font-weight:600;cursor:pointer}</style></head>
<body><main><h1>${title}</h1><p>${text}</p>${action}</main></body></html>`;
}
