"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONFIRMATION_DOCUMENT_LABEL = void 0;
exports.buildOrderConfirmationSvg = buildOrderConfirmationSvg;
exports.buildOrderConfirmationCaption = buildOrderConfirmationCaption;
exports.buildOrderConfirmationSubject = buildOrderConfirmationSubject;
exports.buildOrderConfirmationEmail = buildOrderConfirmationEmail;
const invoice_whatsapp_image_util_1 = require("./invoice-whatsapp-image.util");
exports.CONFIRMATION_DOCUMENT_LABEL = {
    invoice: 'Factura',
    remission: 'Remisión',
    order: 'Orden de venta',
};
const WIDTH = 1080;
const MAX_LINES = 8;
function buildOrderConfirmationSvg(card) {
    const shown = card.lines.slice(0, MAX_LINES);
    const extra = card.lines.length - shown.length;
    const rows = shown.length + (extra > 0 ? 1 : 0);
    const [day, time] = card.deliveryLabel.split(', ');
    const shift = time ? 44 : 0;
    const capitalize = (value) => value[0].toUpperCase() + value.slice(1);
    const listTop = 640 + shift;
    const cardBottom = listTop + 30 + rows * 56;
    const height = cardBottom + 120;
    const text = (x, y, size, fill, value, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${(0, invoice_whatsapp_image_util_1.escapeXml)(value)}</text>`;
    const bold = 'font-weight="bold"';
    const parts = [
        `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" font-family="Roboto">`,
        `<rect width="${WIDTH}" height="${height}" fill="#102820"/>`,
        `<circle cx="980" cy="40" r="240" fill="#1b4332"/>`,
        text(72, 190, 72, '#ffffff', 'Recibimos tu pedido', bold),
        text(72, 262, 34, '#d8f3dc', (0, invoice_whatsapp_image_util_1.clip)(card.customerName, 46)),
        `<rect x="56" y="350" width="968" height="${cardBottom - 350}" rx="36" fill="#ffffff"/>`,
        text(108, 424, 24, '#6b7280', 'Entrega'),
        text(108, 474, 38, '#111827', day ? capitalize(day) : 'Por confirmar', bold),
        ...(time ? [text(108, 520, 30, '#111827', capitalize(time))] : []),
        `<rect x="108" y="${520 + shift}" width="864" height="2" fill="#e5e7eb"/>`,
        text(108, 580 + shift, 24, '#6b7280', `${card.lines.length} ${card.lines.length === 1 ? 'producto' : 'productos'}`),
    ];
    shown.forEach((line, index) => {
        const y = listTop + index * 56;
        parts.push(text(108, y, 28, '#111827', (0, invoice_whatsapp_image_util_1.clip)(line.name, 40)));
        parts.push(text(972, y, 28, '#111827', (0, invoice_whatsapp_image_util_1.clip)(line.quantity, 18), `${bold} text-anchor="end"`));
    });
    if (extra > 0)
        parts.push(text(108, listTop + shown.length * 56, 26, '#6b7280', `y ${extra} más en el PDF`));
    parts.push(text(72, height - 48, 26, '#95d5b2', (0, invoice_whatsapp_image_util_1.clip)(card.issuerName, 40)));
    parts.push(text(1008, height - 48, 22, '#95d5b2', (0, invoice_whatsapp_image_util_1.clip)(card.folio, 24), 'text-anchor="end"'));
    parts.push('</svg>');
    return parts.join('');
}
function buildOrderConfirmationCaption(card) {
    return [
        `Hola ${card.customerName}, ya recibimos tu pedido.`,
        '',
        ...(card.deliveryLabel ? [`Entrega: *${card.deliveryLabel}*`, ''] : []),
        'Si quieres cambiar algo, contéstanos por aquí. ¡Gracias!',
    ].join('\n');
}
function buildOrderConfirmationSubject(card) {
    return ['Recibimos tu pedido', card.issuerName].filter(Boolean).join(' · ');
}
function buildOrderConfirmationEmail(card, withImage) {
    return [
        '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111827;max-width:600px">',
        `<p>Hola ${(0, invoice_whatsapp_image_util_1.escapeXml)(card.customerName)}, ya recibimos tu pedido.</p>`,
        card.deliveryLabel ? `<p>Entrega: <strong>${(0, invoice_whatsapp_image_util_1.escapeXml)(card.deliveryLabel)}</strong></p>` : '',
        withImage ? '<img src="cid:confirmacion" alt="Resumen de tu pedido" width="480" style="max-width:100%;border-radius:12px" />' : '',
        '<p>El detalle completo va en el PDF.</p>',
        `<p>¡Gracias!<br />${(0, invoice_whatsapp_image_util_1.escapeXml)(card.issuerName)}</p>`,
        '</div>',
    ].join('');
}
//# sourceMappingURL=order-confirmation.util.js.map