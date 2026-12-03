"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildPaymentReminderSvg = buildPaymentReminderSvg;
exports.renderPaymentReminderImage = renderPaymentReminderImage;
const path = __importStar(require("path"));
const WIDTH = 1000;
const MARGIN = 32;
const INK = '#0f172a';
const MUTED = '#64748b';
const LINE = '#e2e8f0';
const ROSE = '#e11d48';
const MAX_ITEMS = 8;
function escapeXml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
function clip(value, max) {
    return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
function wrap(value, max, lines) {
    const out = [];
    for (const word of value.trim().split(/\s+/).filter(Boolean)) {
        const last = out[out.length - 1];
        if (last !== undefined && (`${last} ${word}`.length <= max || out.length === lines)) {
            out[out.length - 1] = `${last} ${word}`;
        }
        else {
            out.push(word);
        }
    }
    return out.map((line) => clip(line, max));
}
function capitalize(value) {
    return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}
function usableLogo(logo) {
    const value = String(logo ?? '');
    return /^data:image\/(png|jpe?g|gif);base64,/i.test(value) ? value : null;
}
function daysLabel(days) {
    return days === 1 ? '1 día de atraso' : `${days} días de atraso`;
}
function buildPaymentReminderSvg(input) {
    const logo = usableLogo(input.logoData);
    const org = input.organizationName?.trim() || 'Recordatorio de pago';
    const shown = input.items.slice(0, MAX_ITEMS);
    const hidden = input.items.length - shown.length;
    const count = input.items.length;
    const badgeText = count === 1 ? '1 pago vencido' : `${count} pagos vencidos`;
    const innerX = MARGIN;
    const innerW = WIDTH - MARGIN * 2;
    const orgLines = wrap(org, logo ? 34 : 52, 2);
    const brandY = MARGIN;
    const brandH = Math.max(logo ? 132 : 0, 64 + orgLines.length * 38 + (input.organizationRfc ? 30 : 0));
    const heroY = brandY + brandH + 20;
    const heroH = input.interestTotal ? 360 : 330;
    const cardY = heroY + heroH + 20;
    const headH = 96;
    const rowH = 78;
    const cardH = headH + shown.length * rowH + (hidden > 0 ? 50 : 0) + 20;
    const footerY = cardY + cardH + 20;
    const footerH = 116;
    const height = footerY + footerH + MARGIN;
    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" font-family="Roboto">`);
    parts.push(`<rect width="${WIDTH}" height="${height}" fill="#f1f5f9"/>`);
    parts.push(`<rect x="${innerX}" y="${brandY}" width="${innerW}" height="${brandH}" rx="24" fill="#ffffff" stroke="${LINE}" stroke-width="2"/>`);
    let textX = innerX + 40;
    if (logo) {
        const logoW = 220;
        const logoH = 92;
        parts.push(`<image x="${innerX + 32}" y="${brandY + (brandH - logoH) / 2}" width="${logoW}" height="${logoH}" preserveAspectRatio="xMidYMid meet" xlink:href="${logo}" href="${logo}"/>`);
        parts.push(`<rect x="${innerX + 32 + logoW + 24}" y="${brandY + 28}" width="2" height="${brandH - 56}" fill="${LINE}"/>`);
        textX = innerX + 32 + logoW + 52;
    }
    const textBlockH = orgLines.length * 38 + (input.organizationRfc ? 30 : 0);
    let lineY = brandY + (brandH - textBlockH) / 2 + 30;
    for (const line of orgLines) {
        parts.push(`<text x="${textX}" y="${lineY}" font-size="30" font-weight="bold" fill="#1e3a8a">${escapeXml(line)}</text>`);
        lineY += 38;
    }
    if (input.organizationRfc) {
        parts.push(`<text x="${textX}" y="${lineY - 4}" font-size="21" fill="${MUTED}">RFC ${escapeXml(input.organizationRfc)}</text>`);
    }
    parts.push(`<rect x="${innerX}" y="${heroY}" width="${innerW}" height="${heroH}" rx="24" fill="#312e81"/>`);
    parts.push(`<text x="${innerX + 44}" y="${heroY + 58}" font-size="22" font-weight="bold" fill="#c7d2fe" letter-spacing="3">RECORDATORIO DE PAGO</text>`);
    parts.push(`<text x="${innerX + 44}" y="${heroY + 108}" font-size="32" fill="#e0e7ff">Hola, <tspan font-weight="bold" fill="#ffffff">${escapeXml(clip(input.customerName, 40))}</tspan></text>`);
    parts.push(`<text x="${innerX + 44}" y="${heroY + 148}" font-size="24" fill="#a5b4fc">Total a pagar hoy</text>`);
    parts.push(`<text x="${innerX + 44}" y="${heroY + 232}" font-size="76" font-weight="bold" fill="#ffffff">${escapeXml(clip(input.totalDue, 22))}</text>`);
    let badgeY = heroY + 262;
    if (input.interestTotal) {
        parts.push(`<text x="${innerX + 44}" y="${heroY + 274}" font-size="23" fill="#c7d2fe">Incluye ${escapeXml(input.interestTotal)} de interés moratorio</text>`);
        badgeY = heroY + 292;
    }
    const badgeW = Math.round(badgeText.length * 12.5 + 72);
    parts.push(`<rect x="${innerX + 44}" y="${badgeY}" width="${badgeW}" height="44" rx="22" fill="#fff1f2"/>`);
    parts.push(`<circle cx="${innerX + 44 + 26}" cy="${badgeY + 22}" r="11" fill="${ROSE}"/>`);
    parts.push(`<rect x="${innerX + 44 + 24.5}" y="${badgeY + 15}" width="3" height="9" rx="1.5" fill="#ffffff"/>`);
    parts.push(`<circle cx="${innerX + 44 + 26}" cy="${badgeY + 28.5}" r="1.8" fill="#ffffff"/>`);
    parts.push(`<text x="${innerX + 44 + 48}" y="${badgeY + 30}" font-size="22" font-weight="bold" fill="#be123c">${escapeXml(badgeText)}</text>`);
    parts.push(`<defs><clipPath id="card"><rect x="${innerX}" y="${cardY}" width="${innerW}" height="${cardH}" rx="20"/></clipPath></defs>`);
    parts.push(`<rect x="${innerX}" y="${cardY}" width="${innerW}" height="${cardH}" rx="20" fill="#ffffff" stroke="${LINE}" stroke-width="2"/>`);
    parts.push(`<g clip-path="url(#card)"><rect x="${innerX}" y="${cardY}" width="10" height="${cardH}" fill="${ROSE}"/></g>`);
    const contractLine = input.lot?.trim()
        ? `Contrato ${input.contractNumber || '—'} · ${capitalize(input.lot.trim())}`
        : `Contrato ${input.contractNumber || '—'}`;
    parts.push(`<text x="${innerX + 44}" y="${cardY + 48}" font-size="26" font-weight="bold" fill="${INK}">${escapeXml(clip(contractLine, 58))}</text>`);
    parts.push(`<text x="${innerX + 44}" y="${cardY + 80}" font-size="21" fill="${MUTED}">Cuotas vencidas</text>`);
    shown.forEach((item, index) => {
        const rowTop = cardY + headH + index * rowH;
        parts.push(`<rect x="${innerX + 44}" y="${rowTop}" width="${innerW - 80}" height="1.5" fill="#eef2f7"/>`);
        parts.push(`<text x="${innerX + 44}" y="${rowTop + 34}" font-size="25" font-weight="bold" fill="${INK}">${escapeXml(clip(item.label, 24))}</text>`);
        parts.push(`<text x="${innerX + 44}" y="${rowTop + 62}" font-size="20" fill="${MUTED}">Vencía el ${escapeXml(item.dueDate)} · <tspan fill="#be123c" font-weight="bold">${escapeXml(daysLabel(item.daysOverdue))}</tspan></text>`);
        parts.push(`<text x="${innerX + innerW - 40}" y="${rowTop + 34}" font-size="26" font-weight="bold" fill="${INK}" text-anchor="end">${escapeXml(clip(item.total, 20))}</text>`);
        if (item.interest) {
            parts.push(`<text x="${innerX + innerW - 40}" y="${rowTop + 62}" font-size="20" fill="#b45309" text-anchor="end">incluye ${escapeXml(item.interest)} de interés</text>`);
        }
    });
    if (hidden > 0) {
        const y = cardY + headH + shown.length * rowH + 34;
        parts.push(`<text x="${innerX + 44}" y="${y}" font-size="21" fill="${MUTED}">y ${hidden} cuota${hidden === 1 ? '' : 's'} más</text>`);
    }
    parts.push(`<rect x="${innerX}" y="${footerY}" width="${innerW}" height="${footerH}" rx="20" fill="#eef2ff"/>`);
    parts.push(`<text x="${innerX + 36}" y="${footerY + 48}" font-size="27" font-weight="bold" fill="#312e81">Si ya pagaste, ignora este mensaje.</text>`);
    parts.push(`<text x="${innerX + 36}" y="${footerY + 88}" font-size="21" fill="#4338ca">Para cualquier duda, responde a este mensaje.</text>`);
    parts.push('</svg>');
    return parts.join('');
}
function renderPaymentReminderImage(input) {
    let Resvg;
    try {
        Resvg = require('@resvg/resvg-js').Resvg;
    }
    catch {
        return null;
    }
    const fontsDir = path.join(process.cwd(), 'src/_public/fonts');
    try {
        const resvg = new Resvg(buildPaymentReminderSvg(input), {
            fitTo: { mode: 'width', value: WIDTH },
            font: {
                fontFiles: [path.join(fontsDir, 'Roboto-Regular.ttf'), path.join(fontsDir, 'Roboto-Bold.ttf')],
                loadSystemFonts: false,
                defaultFontFamily: 'Roboto',
            },
        });
        return Buffer.from(resvg.render().asPng());
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=payment-reminder-image.util.js.map