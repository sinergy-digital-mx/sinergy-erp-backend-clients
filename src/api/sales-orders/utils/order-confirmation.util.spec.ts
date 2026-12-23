import { buildOrderConfirmationCaption, buildOrderConfirmationEmail, buildOrderConfirmationSvg, OrderConfirmationCard } from './order-confirmation.util';

const card: OrderConfirmationCard = {
  folio: 'OSV-000127',
  customerName: 'Tacos & <Más>',
  issuerName: 'La Verdulería',
  deliveryLabel: 'Dec 24 26 · 10:00 AM',
  totalLabel: '$750.00',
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
    expect(svg).toContain('y 2 más en el documento');
  });

  it('escapa el nombre del cliente en la foto y en el correo', () => {
    for (const html of [buildOrderConfirmationSvg(card), buildOrderConfirmationEmail(card, true)]) {
      expect(html).not.toContain('<Más>');
      expect(html).toContain('&lt;Más&gt;');
    }
  });

  it('sin fecha no menciona la entrega en el mensaje', () => {
    const caption = buildOrderConfirmationCaption({ ...card, deliveryLabel: '' });
    expect(caption).not.toContain('Entrega');
    expect(caption).toContain('Adjuntamos remisión en PDF.');
  });
});
