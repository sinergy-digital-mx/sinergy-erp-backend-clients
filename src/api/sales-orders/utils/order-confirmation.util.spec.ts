import { buildOrderConfirmationCaption, buildOrderConfirmationEmail, buildOrderConfirmationSubject, buildOrderConfirmationSvg, OrderConfirmationCard } from './order-confirmation.util';

const card: OrderConfirmationCard = {
  folio: 'OSV-000127',
  customerName: 'Tacos & <Más>',
  issuerName: 'La Verdulería',
  deliveryLabel: 'jueves 24 de diciembre, aproximadamente a las 10:00 AM',
  lines: Array.from({ length: 10 }, (_, i) => ({ name: `Producto ${i + 1}`, quantity: '2 Kilo' })),
  document: 'remission',
  documentFolio: null,
};

describe('confirmación de la orden', () => {
  it('la foto muestra 8 productos y cuenta los demás', () => {
    const svg = buildOrderConfirmationSvg(card);
    expect(svg).toContain('OSV-000127');
    expect(svg).toContain('Producto 8');
    expect(svg).not.toContain('Producto 9');
    expect(svg).toContain('y 2 más en el PDF');
  });

  it('escapa el nombre del cliente en la foto y en el correo', () => {
    for (const html of [buildOrderConfirmationSvg(card), buildOrderConfirmationEmail(card, true)]) {
      expect(html).not.toContain('<Más>');
      expect(html).toContain('&lt;Más&gt;');
    }
  });

  it('el mensaje y el correo no llevan folio ni nombres internos de documentos', () => {
    for (const text of [buildOrderConfirmationCaption(card), buildOrderConfirmationSubject(card), buildOrderConfirmationEmail(card, true)]) {
      expect(text).not.toMatch(/OSV|folio|remisi|orden de venta|adjunt/i);
    }
  });

  it('no lleva totales: cambian al pesar', () => {
    for (const text of [buildOrderConfirmationCaption(card), buildOrderConfirmationEmail(card, true), buildOrderConfirmationSvg(card)]) {
      expect(text).not.toMatch(/total|\$/i);
    }
  });

  it('la hora sale como aproximada, en su propia línea de la foto', () => {
    const svg = buildOrderConfirmationSvg(card);
    expect(svg).toContain('>Jueves 24 de diciembre<');
    expect(svg).toContain('>Aproximadamente a las 10:00 AM<');
    expect(buildOrderConfirmationSvg({ ...card, deliveryLabel: '' })).toContain('Por confirmar');
  });

  it('sin fecha no menciona la entrega en el mensaje', () => {
    const caption = buildOrderConfirmationCaption({ ...card, deliveryLabel: '' });
    expect(caption).not.toContain('Entrega');
  });
});
