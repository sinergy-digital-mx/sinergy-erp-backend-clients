import { clip, escapeXml } from './invoice-whatsapp-image.util';

export type OrderConfirmationDocument = 'invoice' | 'remission' | 'order';

export const CONFIRMATION_DOCUMENT_LABEL: Record<OrderConfirmationDocument, string> = {
  invoice: 'Factura',
  remission: 'Remisión',
  order: 'Orden de venta',
};

export interface OrderConfirmationCard {
  folio: string;
  customerName: string;
  issuerName: string;
  /** «Dec 24 26 · 10:00 AM», vacío si no tiene fecha. */
  deliveryLabel: string;
  totalLabel: string;
  lines: { name: string; quantity: string }[];
  document: OrderConfirmationDocument;
  documentFolio: string | null;
}

const WIDTH = 1080;
const MAX_LINES = 8;

/** Foto de la confirmación: folio grande, entrega, productos y total. */
export function buildOrderConfirmationSvg(card: OrderConfirmationCard): string {
  const shown = card.lines.slice(0, MAX_LINES);
  const extra = card.lines.length - shown.length;
  const rows = shown.length + (extra > 0 ? 1 : 0);
  const listTop = 640;
  const cardBottom = listTop + 30 + rows * 56 + 150;
  const height = cardBottom + 120;
  const text = (x: number, y: number, size: number, fill: string, value: string, more = '') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${escapeXml(value)}</text>`;
  const bold = 'font-weight="bold"';

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" font-family="Roboto">`,
    `<rect width="${WIDTH}" height="${height}" fill="#102820"/>`,
    `<circle cx="980" cy="40" r="240" fill="#1b4332"/>`,
    text(72, 130, 26, '#95d5b2', 'Recibimos tu pedido'),
    text(72, 230, 84, '#ffffff', clip(card.folio, 20), bold),
    text(72, 296, 32, '#d8f3dc', clip(card.customerName, 46)),
    `<rect x="56" y="350" width="968" height="${cardBottom - 350}" rx="36" fill="#ffffff"/>`,
    text(108, 424, 24, '#6b7280', 'Entrega'),
    text(108, 474, 38, '#111827', card.deliveryLabel || 'Por confirmar', bold),
    text(972, 424, 24, '#6b7280', 'Adjunto', 'text-anchor="end"'),
    text(
      972,
      474,
      30,
      '#111827',
      clip([CONFIRMATION_DOCUMENT_LABEL[card.document], card.document === 'invoice' ? card.documentFolio : null].filter(Boolean).join(' '), 24),
      `${bold} text-anchor="end"`,
    ),
    `<rect x="108" y="520" width="864" height="2" fill="#e5e7eb"/>`,
    text(108, 580, 24, '#6b7280', `${card.lines.length} ${card.lines.length === 1 ? 'producto' : 'productos'}`),
  ];
  shown.forEach((line, index) => {
    const y = listTop + index * 56;
    parts.push(text(108, y, 28, '#111827', clip(line.name, 40)));
    parts.push(text(972, y, 28, '#111827', clip(line.quantity, 18), `${bold} text-anchor="end"`));
  });
  if (extra > 0) parts.push(text(108, listTop + shown.length * 56, 26, '#6b7280', `y ${extra} más en el documento`));
  const totalY = cardBottom - 60;
  parts.push(`<rect x="108" y="${totalY - 70}" width="864" height="2" fill="#e5e7eb"/>`);
  parts.push(text(108, totalY, 28, '#6b7280', 'Total'));
  parts.push(text(972, totalY, 46, '#111827', clip(card.totalLabel, 22), `${bold} text-anchor="end"`));
  parts.push(text(72, height - 48, 26, '#95d5b2', clip(card.issuerName, 60)));
  parts.push('</svg>');
  return parts.join('');
}

export function buildOrderConfirmationCaption(card: OrderConfirmationCard): string {
  return [
    `Hola ${card.customerName}, recibimos tu pedido *${card.folio}*.`,
    '',
    card.deliveryLabel ? `Entrega: *${card.deliveryLabel}*` : null,
    `Total: *${card.totalLabel}*`,
    '',
    `Adjuntamos ${CONFIRMATION_DOCUMENT_LABEL[card.document].toLowerCase()} en PDF.`,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function buildOrderConfirmationEmail(card: OrderConfirmationCard, withImage: boolean): string {
  const row = (label: string, value: string) =>
    `<tr><td style="padding:4px 16px 4px 0;color:#6b7280">${label}</td><td style="padding:4px 0"><strong>${escapeXml(value)}</strong></td></tr>`;
  return [
    '<div style="font-family:Arial,sans-serif;font-size:14px;color:#111827;max-width:600px">',
    `<p>Hola ${escapeXml(card.customerName)}, recibimos tu pedido.</p>`,
    '<table style="border-collapse:collapse;margin:0 0 16px">',
    row('Folio', card.folio),
    card.deliveryLabel ? row('Entrega', card.deliveryLabel) : '',
    row('Total', card.totalLabel),
    '</table>',
    withImage ? '<img src="cid:confirmacion" alt="Resumen del pedido" width="480" style="max-width:100%;border-radius:12px" />' : '',
    `<p>Adjuntamos ${CONFIRMATION_DOCUMENT_LABEL[card.document].toLowerCase()} en PDF.</p>`,
    `<p style="color:#6b7280">${escapeXml(card.issuerName)}</p>`,
    '</div>',
  ].join('');
}
