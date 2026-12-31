import type { CampaignContent } from '../../../entities/bulk-emails/email-campaign.entity';

export interface CampaignBrand {
  company_name: string;
  address: string;
  color: string;
  logo_url: string | null;
}

export interface CampaignPerson {
  first_name: string;
  full_name: string;
  company: string;
}

export interface RenderInput {
  subject: string;
  preheader: string;
  content: CampaignContent;
  brand: CampaignBrand;
  person: CampaignPerson;
  image_url: string | null;
  unsubscribe_url: string;
}

const FONT = "font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;";
const TOKEN = /\{\{\s*(nombre|nombre_completo|empresa)\s*(?:\|([^{}]*))?\}\}/gi;

export const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** {{nombre}}, {{nombre_completo}} y {{empresa}}. Con {{nombre|vecino}} se usa «vecino» si no hay dato. */
export function fillTokens(text: string, person: CampaignPerson, encode: (value: string) => string = (value) => value): string {
  const values: Record<string, string> = {
    nombre: person.first_name,
    nombre_completo: person.full_name,
    empresa: person.company,
  };
  return (
    text
      // Sin dato ni alternativa, «Hola {{nombre}},» queda «Hola,».
      .replace(new RegExp(`[ \\t]?${TOKEN.source}`, 'gi'), (match, key: string, fallback?: string) => {
        const lead = /^[ \t]/.test(match) ? match[0] : '';
        const value = values[key.toLowerCase()]?.trim();
        // La alternativa viene del texto de la campaña, que ya está codificado.
        const filled = value ? encode(value) : (fallback ?? '').trim();
        return filled ? lead + filled : '';
      })
  );
}

export const isSafeLink = (url: string): boolean => /^(https?:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+|tel:[+\d\s()-]+)$/i.test(url.trim());

/** Texto del formulario a HTML: párrafos, «- » como lista, **negritas** y ligas. */
export function formatBody(text: string, color: string): string {
  const inline = (value: string) =>
    escapeHtml(value)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (url) => `<a href="${url}" style="color:${color};">${url}</a>`);
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split('\n');
      if (lines.every((line) => /^\s*[-•]\s+/.test(line))) {
        const items = lines.map((line) => `<li style="margin:0 0 6px;">${inline(line.replace(/^\s*[-•]\s+/, ''))}</li>`).join('');
        return `<ul style="margin:0 0 18px;padding:0 0 0 22px;">${items}</ul>`;
      }
      return `<p style="margin:0 0 18px;">${lines.map(inline).join('<br>')}</p>`;
    })
    .join('');
}

function footer(input: RenderInput): string {
  const { company_name: company, address } = input.brand;
  return `<div style="padding:20px 28px 28px;${FONT}font-size:12px;line-height:18px;color:#6b7280;text-align:center;">
${escapeHtml(company)}${address ? `<br>${escapeHtml(address)}` : ''}<br><br>
Recibes este correo porque nos diste tus datos de contacto.<br>
<a href="${escapeHtml(input.unsubscribe_url)}" style="color:#6b7280;text-decoration:underline;">Dejar de recibir estos correos</a>
</div>`;
}

const hiddenPreheader = (text: string) =>
  text ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(text)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>` : '';

function simpleHtml(input: RenderInput): string {
  const { content, brand } = input;
  const color = /^#[0-9a-f]{6}$/i.test(brand.color) ? brand.color : '#1f2937';
  const head = brand.logo_url
    ? `<img src="${escapeHtml(brand.logo_url)}" alt="${escapeHtml(brand.company_name)}" height="48" style="display:inline-block;height:48px;max-width:240px;border:0;">`
    : `<span style="${FONT}font-size:18px;font-weight:bold;color:${color};">${escapeHtml(brand.company_name)}</span>`;
  const image = input.image_url
    ? `<tr><td><img src="${escapeHtml(input.image_url)}" alt="" width="600" style="display:block;width:100%;height:auto;border:0;"></td></tr>`
    : '';
  const title = content.title?.trim()
    ? `<h1 style="margin:0 0 16px;font-size:24px;line-height:31px;color:#111827;">${escapeHtml(content.title.trim())}</h1>`
    : '';
  const button =
    content.button_text?.trim() && content.button_url && isSafeLink(content.button_url)
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 10px;"><tr><td bgcolor="${color}" style="border-radius:6px;"><a href="${escapeHtml(content.button_url.trim())}" style="display:inline-block;padding:13px 26px;${FONT}font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">${escapeHtml(content.button_text.trim())}</a></td></tr></table>`
      : '';
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(input.subject)}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;">${hiddenPreheader(input.preheader)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f3f4f6;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:10px;overflow:hidden;">
<tr><td align="center" style="padding:22px 28px;border-bottom:3px solid ${color};">${head}</td></tr>
${image}
<tr><td style="padding:28px 28px 16px;${FONT}font-size:16px;line-height:25px;color:#374151;">${title}${formatBody(content.body ?? '', color)}${button}</td></tr>
</table>
${footer(input)}
</td></tr></table></body></html>`;
}

/** HTML propio: se respeta tal cual y siempre lleva el pie con la baja. */
function customHtml(input: RenderInput): string {
  const html = input.content.html ?? '';
  const pre = hiddenPreheader(input.preheader);
  if (/<\/body>/i.test(html)) {
    const at = html.toLowerCase().lastIndexOf('</body>');
    const withFooter = html.slice(0, at) + footer(input) + html.slice(at);
    return withFooter.replace(/<body[^>]*>/i, (tag) => tag + pre);
  }
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;">${pre}${html}${footer(input)}</body></html>`;
}

export function renderCampaign(input: RenderInput): { subject: string; html: string } {
  const html = input.content.mode === 'html' ? customHtml(input) : simpleHtml(input);
  return {
    subject: fillTokens(input.subject, input.person).replace(/\s+/g, ' ').trim(),
    html: fillTokens(html, input.person, escapeHtml),
  };
}
