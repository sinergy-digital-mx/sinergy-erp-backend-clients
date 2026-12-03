import {
  buildPaymentReminderSvg,
  ReminderImageInput,
  renderPaymentReminderImage,
} from './payment-reminder-image.util';

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const base: ReminderImageInput = {
  organizationName: 'DESARROLLOS DEL MAR & ASOCIADOS SA DE CV',
  organizationRfc: 'DMA010101AAA',
  logoData: null,
  customerName: 'Ana López <Pérez>',
  totalDue: '$875.00 USD',
  interestTotal: '$25.00 USD',
  contractNumber: 'CONT-2-16',
  lot: 'lote 1, manzana 6',
  items: [
    { label: 'Enganche #1', dueDate: '20 de noviembre de 2026', daysOverdue: 12, total: '$500.00 USD', interest: null },
    { label: 'Pago #3', dueDate: '5 de noviembre de 2026', daysOverdue: 27, total: '$275.00 USD', interest: '$25.00 USD' },
  ],
};

describe('payment-reminder-image.util', () => {
  it('escapa el texto y muestra total, cuotas y pie', () => {
    const svg = buildPaymentReminderSvg(base);
    expect(svg).toContain('RECORDATORIO DE PAGO');
    expect(svg).toContain('Ana López &lt;Pérez&gt;');
    expect(svg).toContain('&amp; ASOCIADOS');
    expect(svg).toContain('$875.00 USD');
    expect(svg).toContain('Incluye $25.00 USD de interés moratorio');
    expect(svg).toContain('2 pagos vencidos');
    expect(svg).toContain('27 días de atraso');
    expect(svg).toContain('Contrato CONT-2-16 · Lote 1, manzana 6');
    expect(svg).toContain('Si ya pagaste, ignora este mensaje.');
    expect(svg).not.toMatch(/tenant/i);
  });

  it('más de 8 cuotas: muestra "y N más"', () => {
    const items = Array.from({ length: 10 }, (_, i) => ({ ...base.items[1], label: `Pago #${i + 1}` }));
    const svg = buildPaymentReminderSvg({ ...base, items, interestTotal: null });
    expect(svg).toContain('y 2 cuotas más');
    expect(svg).not.toContain('Incluye');
  });

  it('genera un PNG (con y sin logo)', () => {
    for (const logoData of [null, TINY_PNG]) {
      const png = renderPaymentReminderImage({ ...base, logoData });
      expect(png).toBeInstanceOf(Buffer);
      expect(png!.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    }
  });
});
