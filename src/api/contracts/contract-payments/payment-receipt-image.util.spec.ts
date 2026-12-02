import * as fs from 'fs';
import {
  buildPaymentReceiptSvg,
  ReceiptImageInput,
  renderPaymentReceiptImage,
} from './payment-receipt-image.util';

// PNG 1x1 transparente para probar el logo.
const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const base: ReceiptImageInput = {
  kind: 'payment',
  organizationName: 'DESARROLLOS DEL MAR & ASOCIADOS SA DE CV',
  organizationRfc: 'DMA010101AAA',
  logoData: null,
  customerName: 'Ana López <Pérez>',
  amountPaid: '$120.63 USD',
  concept: 'Pago #1 · diciembre de 2026',
  contractNumber: 'CONT-2-16',
  lot: 'lote 1, manzana 6',
  paymentDate: '3 de diciembre de 2026',
  paymentMethod: 'depósito bancario',
  pendingAmount: null,
};

describe('payment-receipt-image.util', () => {
  it('escapa el texto y muestra los datos del pago', () => {
    const svg = buildPaymentReceiptSvg(base);
    expect(svg).toContain('Ana López &lt;Pérez&gt;');
    expect(svg).toContain('&amp; ASOCIADOS');
    expect(svg).toContain('RECIBO DE PAGO');
    expect(svg).toContain('$120.63 USD');
    expect(svg).toContain('Lote 1, manzana 6');
    expect(svg).toContain('Depósito bancario');
    expect(svg).toContain('Pago recibido');
    expect(svg).not.toContain('Saldo de este pago');
    expect(svg).not.toMatch(/tenant/i);
  });

  it('enganche parcial: título, saldo y sin lote ni forma de pago', () => {
    const svg = buildPaymentReceiptSvg({
      ...base,
      kind: 'downpayment',
      lot: null,
      paymentMethod: null,
      pendingAmount: '$50.00 USD',
    });
    expect(svg).toContain('RECIBO DE ENGANCHE');
    expect(svg).toContain('Pago parcial recibido');
    expect(svg).toContain('Saldo de este pago');
    expect(svg).not.toContain('Forma de pago');
    expect(svg).not.toContain('>Lote<');
  });

  it('incluye el logo PNG/JPG y omite formatos no soportados', () => {
    expect(buildPaymentReceiptSvg({ ...base, logoData: TINY_PNG })).toContain('<image');
    expect(buildPaymentReceiptSvg({ ...base, logoData: 'data:image/webp;base64,AAAA' })).not.toContain('<image');
  });

  it('genera un PNG válido', () => {
    const png = renderPaymentReceiptImage({ ...base, logoData: TINY_PNG });
    expect(png).not.toBeNull();
    expect(png!.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    if (process.env.RECEIPT_PNG_OUT) fs.writeFileSync(process.env.RECEIPT_PNG_OUT, png!);
  });
});
