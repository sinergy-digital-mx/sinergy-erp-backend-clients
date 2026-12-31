"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSafeLink = exports.escapeHtml = void 0;
exports.fillTokens = fillTokens;
exports.formatBody = formatBody;
exports.renderCampaign = renderCampaign;
const FONT = "font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;";
const TOKEN = /\{\{\s*(nombre|nombre_completo|empresa)\s*(?:\|([^{}]*))?\}\}/gi;
const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
exports.escapeHtml = escapeHtml;
function fillTokens(text, person, encode = (value) => value) {
    const values = {
        nombre: person.first_name,
        nombre_completo: person.full_name,
        empresa: person.company,
    };
    return (text
        .replace(new RegExp(`[ \\t]?${TOKEN.source}`, 'gi'), (match, key, fallback) => {
        const lead = /^[ \t]/.test(match) ? match[0] : '';
        const value = values[key.toLowerCase()]?.trim();
        const filled = value ? encode(value) : (fallback ?? '').trim();
        return filled ? lead + filled : '';
    }));
}
const isSafeLink = (url) => /^(https?:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+|tel:[+\d\s()-]+)$/i.test(url.trim());
exports.isSafeLink = isSafeLink;
function formatBody(text, color) {
    const inline = (value) => (0, exports.escapeHtml)(value)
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
function footer(input) {
    const { company_name: company, address } = input.brand;
    return `<div style="padding:20px 28px 28px;${FONT}font-size:12px;line-height:18px;color:#6b7280;text-align:center;">
${(0, exports.escapeHtml)(company)}${address ? `<br>${(0, exports.escapeHtml)(address)}` : ''}<br><br>
Recibes este correo porque nos diste tus datos de contacto.<br>
<a href="${(0, exports.escapeHtml)(input.unsubscribe_url)}" style="color:#6b7280;text-decoration:underline;">Dejar de recibir estos correos</a>
</div>`;
}
const hiddenPreheader = (text) => text ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${(0, exports.escapeHtml)(text)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>` : '';
function simpleHtml(input) {
    const { content, brand } = input;
    const color = /^#[0-9a-f]{6}$/i.test(brand.color) ? brand.color : '#1f2937';
    const head = brand.logo_url
        ? `<img src="${(0, exports.escapeHtml)(brand.logo_url)}" alt="${(0, exports.escapeHtml)(brand.company_name)}" height="48" style="display:inline-block;height:48px;max-width:240px;border:0;">`
        : `<span style="${FONT}font-size:18px;font-weight:bold;color:${color};">${(0, exports.escapeHtml)(brand.company_name)}</span>`;
    const image = input.image_url
        ? `<tr><td><img src="${(0, exports.escapeHtml)(input.image_url)}" alt="" width="600" style="display:block;width:100%;height:auto;border:0;"></td></tr>`
        : '';
    const title = content.title?.trim()
        ? `<h1 style="margin:0 0 16px;font-size:24px;line-height:31px;color:#111827;">${(0, exports.escapeHtml)(content.title.trim())}</h1>`
        : '';
    const button = content.button_text?.trim() && content.button_url && (0, exports.isSafeLink)(content.button_url)
        ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 10px;"><tr><td bgcolor="${color}" style="border-radius:6px;"><a href="${(0, exports.escapeHtml)(content.button_url.trim())}" style="display:inline-block;padding:13px 26px;${FONT}font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">${(0, exports.escapeHtml)(content.button_text.trim())}</a></td></tr></table>`
        : '';
    return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${(0, exports.escapeHtml)(input.subject)}</title></head>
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
function customHtml(input) {
    const html = input.content.html ?? '';
    const pre = hiddenPreheader(input.preheader);
    if (/<\/body>/i.test(html)) {
        const at = html.toLowerCase().lastIndexOf('</body>');
        const withFooter = html.slice(0, at) + footer(input) + html.slice(at);
        return withFooter.replace(/<body[^>]*>/i, (tag) => tag + pre);
    }
    return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;">${pre}${html}${footer(input)}</body></html>`;
}
function renderCampaign(input) {
    const html = input.content.mode === 'html' ? customHtml(input) : simpleHtml(input);
    return {
        subject: fillTokens(input.subject, input.person).replace(/\s+/g, ' ').trim(),
        html: fillTokens(html, input.person, exports.escapeHtml),
    };
}
//# sourceMappingURL=campaign-html.util.js.map