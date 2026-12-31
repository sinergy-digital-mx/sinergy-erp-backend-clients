import type { CampaignContent } from '../../../entities/bulk-emails/email-campaign.entity';
import { DESIGN_STYLES, boxRadius, normalizeDesign, renderDesignRows } from './campaign-design.util';
import { escapeHtml, formatBody, inkOn, isSafeLink } from './email-markup.util';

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
  /** Dirección pública de una foto subida. */
  image_url: (id: string) => string | null;
  unsubscribe_url: string;
  /** Vista previa del editor: bloques numerados y fotos que faltan a la vista. */
  editable?: boolean;
}

const FONT = "font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;";
const TOKEN = /\{\{\s*(nombre|nombre_completo|empresa)\s*(?:\|([^{}]*))?\}\}/gi;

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

function footer(input: RenderInput, ink = '#6b7280'): string {
  const { company_name: company, address } = input.brand;
  return `<div style="padding:20px 28px 28px;${FONT}font-size:12px;line-height:18px;color:${ink};text-align:center;">
${escapeHtml(company)}${address ? `<br>${escapeHtml(address)}` : ''}<br><br>
Recibes este correo porque nos diste tus datos de contacto.<br>
<a href="${escapeHtml(input.unsubscribe_url)}" style="color:${ink};text-decoration:underline;">Dejar de recibir estos correos</a>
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
  const imageUrl = content.image_id ? input.image_url(content.image_id) : null;
  const image = imageUrl
    ? `<tr><td><img src="${escapeHtml(imageUrl)}" alt="" width="600" style="display:block;width:100%;height:auto;border:0;"></td></tr>`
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

/** Correo por bloques, de la IA o editado a mano. */
function designHtml(input: RenderInput): string {
  const design = normalizeDesign(input.content.design);
  const { theme } = design;
  const rows = renderDesignRows(design, {
    company_name: input.brand.company_name,
    logo_url: input.brand.logo_url,
    image_url: input.image_url,
    editable: input.editable,
  });
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(input.subject)}</title><style>${DESIGN_STYLES}</style></head>
<body style="margin:0;padding:0;background:${theme.background};">${hiddenPreheader(input.preheader)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${theme.background};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${theme.surface};border-radius:${boxRadius(theme)}px;overflow:hidden;">
${rows}
</table>
${footer(input, inkOn(theme.background, '#6b7280'))}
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
  const { mode } = input.content;
  const html = mode === 'html' ? customHtml(input) : mode === 'design' ? designHtml(input) : simpleHtml(input);
  return {
    subject: fillTokens(input.subject, input.person).replace(/\s+/g, ' ').trim(),
    html: fillTokens(html, input.person, escapeHtml),
  };
}
