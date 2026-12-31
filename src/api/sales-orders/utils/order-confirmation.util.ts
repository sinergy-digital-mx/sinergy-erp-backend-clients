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
  /** «jueves 24 de diciembre, aproximadamente a las 10:00 AM», vacío si no tiene fecha. */
  deliveryLabel: string;
  lines: { name: string; quantity: string }[];
  document: OrderConfirmationDocument;
  documentFolio: string | null;
}

const WIDTH = 1080;
const MAX_LINES = 8;

/** Foto de la confirmación: entrega y productos. Sin total, porque cambia al pesar. El folio va chico al pie, solo como referencia. */
export function buildOrderConfirmationSvg(card: OrderConfirmationCard): string {
  const shown = card.lines.slice(0, MAX_LINES);
  const extra = card.lines.length - shown.length;
  const rows = shown.length + (extra > 0 ? 1 : 0);
  // La hora va en su propia línea: junto a la fecha no cabe.
  const [day, time] = card.deliveryLabel.split(', ');
  const shift = time ? 44 : 0;
  const capitalize = (value: string) => value[0].toUpperCase() + value.slice(1);
  const listTop = 640 + shift;
  const cardBottom = listTop + 30 + rows * 56;
  const height = cardBottom + 120;
  const text = (x: number, y: number, size: number, fill: string, value: string, more = '') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${escapeXml(value)}</text>`;
  const bold = 'font-weight="bold"';

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" font-family="Roboto">`,
    `<rect width="${WIDTH}" height="${height}" fill="#102820"/>`,
    `<circle cx="980" cy="40" r="240" fill="#1b4332"/>`,
    text(72, 190, 72, '#ffffff', 'Recibimos tu pedido', bold),
    text(72, 262, 34, '#d8f3dc', clip(card.customerName, 46)),
    `<rect x="56" y="350" width="968" height="${cardBottom - 350}" rx="36" fill="#ffffff"/>`,
    text(108, 424, 24, '#6b7280', 'Entrega'),
    text(108, 474, 38, '#111827', day ? capitalize(day) : 'Por confirmar', bold),
    ...(time ? [text(108, 520, 30, '#111827', capitalize(time))] : []),
    `<rect x="108" y="${520 + shift}" width="864" height="2" fill="#e5e7eb"/>`,
    text(108, 580 + shift, 24, '#6b7280', `${card.lines.length} ${card.lines.length === 1 ? 'producto' : 'productos'}`),
  ];
  shown.forEach((line, index) => {
    const y = listTop + index * 56;
    parts.push(text(108, y, 28, '#111827', clip(line.name, 40)));
    parts.push(text(972, y, 28, '#111827', clip(line.quantity, 18), `${bold} text-anchor="end"`));
  });
  if (extra > 0) parts.push(text(108, listTop + shown.length * 56, 26, '#6b7280', `y ${extra} más en el PDF`));
  parts.push(text(72, height - 48, 26, '#95d5b2', clip(card.issuerName, 40)));
  parts.push(text(1008, height - 48, 22, '#95d5b2', clip(card.folio, 24), 'text-anchor="end"'));
  parts.push('</svg>');
  return parts.join('');
}

export function buildOrderConfirmationCaption(card: OrderConfirmationCard): string {
  return [
    `Hola ${card.customerName}, ya recibimos tu pedido.`,
    '',
    ...(card.deliveryLabel ? [`Entrega: *${card.deliveryLabel}*`, ''] : []),
    'Si quieres cambiar algo, contéstanos por aquí. ¡Gracias!',
  ].join('\n');
}

export function buildOrderConfirmationSubject(card: OrderConfirmationCard): string {
  return ['Recibimos tu pedido', card.issuerName].filter(Boolean).join(' · ');
}

export function buildOrderConfirmationEmail(card: OrderConfirmationCard, withImage: boolean): string {
  return [
    '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111827;max-width:600px">',
    `<p>Hola ${escapeXml(card.customerName)}, ya recibimos tu pedido.</p>`,
    card.deliveryLabel ? `<p>Entrega: <strong>${escapeXml(card.deliveryLabel)}</strong></p>` : '',
    withImage ? '<img src="cid:confirmacion" alt="Resumen de tu pedido" width="480" style="max-width:100%;border-radius:12px" />' : '',
    '<p>El detalle completo va en el PDF.</p>',
    `<p>¡Gracias!<br />${escapeXml(card.issuerName)}</p>`,
    '</div>',
  ].join('');
}
