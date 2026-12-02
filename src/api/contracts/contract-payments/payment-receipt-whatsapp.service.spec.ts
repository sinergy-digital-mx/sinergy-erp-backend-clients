import { BadRequestException } from '@nestjs/common';
import { WHATSAPP_NOT_CONNECTED_MESSAGE } from '../../whatsapp/utils/whatsapp-errors';
import { PaymentReceiptWhatsappService } from './payment-receipt-whatsapp.service';
import {
  buildReceiptWhatsappCaption,
  customerFirstName,
  customerWhatsappPhone,
  receiptConceptLabel,
  resolveReceiptWhatsappPhone,
} from './payment-receipt-whatsapp.util';

describe('payment-receipt-whatsapp.util', () => {
  it('usa el teléfono del cliente con su lada', () => {
    expect(customerWhatsappPhone({ phone: '664 174 5294', phone_code: '+52' })).toBe('526641745294');
  });

  it('cae al teléfono adicional si falta el principal', () => {
    expect(
      customerWhatsappPhone({ phone: '', additional_phone: '(555) 123-4567', additional_phone_code: '1' }),
    ).toBe('15551234567');
  });

  it('normaliza 10 dígitos de México a 52…', () => {
    expect(resolveReceiptWhatsappPhone(undefined, { phone: '6641745294' })).toEqual({
      phone: '526641745294',
    });
  });

  it('prioriza el teléfono escrito sobre el del cliente', () => {
    expect(resolveReceiptWhatsappPhone('+52 1 664 000 1111', { phone: '6641745294' })).toEqual({
      phone: '526640001111',
    });
  });

  it('pide un teléfono si el cliente no tiene', () => {
    expect(resolveReceiptWhatsappPhone('', { phone: null })).toEqual({
      error: 'Indica un teléfono. El cliente no tiene uno registrado.',
    });
  });

  it('rechaza números inválidos', () => {
    expect(resolveReceiptWhatsappPhone('12345', null)).toEqual({
      error: 'El número de teléfono no es válido.',
    });
  });

  it('arma un texto amable con saludo, lote, forma de pago y razón social', () => {
    expect(
      buildReceiptWhatsappCaption({
        kind: 'payment',
        first_name: 'Ana',
        payment_number: '7',
        contract_number: 'CONT-001',
        lot: 'lote 1, manzana 6',
        amount_paid: '$1,250.00 USD',
        payment_date: '3 de diciembre de 2026',
        payment_method: 'depósito bancario',
        organization_name: 'Desarrollos del Mar SA de CV',
      }),
    ).toBe(
      [
        'Hola Ana, 👋',
        'Te compartimos el recibo de tu pago #7 del contrato CONT-001 (lote 1, manzana 6).',
        '',
        'Monto: *$1,250.00 USD*',
        'Fecha: 3 de diciembre de 2026',
        'Forma de pago: Depósito bancario',
        '',
        '¡Gracias por tu pago!',
        '— Desarrollos del Mar SA de CV',
      ].join('\n'),
    );
  });

  it('omite lote, forma de pago y nombre cuando no hay datos', () => {
    const caption = buildReceiptWhatsappCaption({
      kind: 'downpayment',
      payment_number: 2,
      contract_number: 'CONT-2-16',
      amount_paid: '$120.63 USD',
      payment_date: '—',
    });
    expect(caption).toBe(
      [
        'Hola, 👋',
        'Te compartimos el recibo de tu pago de enganche #2 del contrato CONT-2-16.',
        '',
        'Monto: *$120.63 USD*',
        '',
        '¡Gracias por tu pago!',
      ].join('\n'),
    );
    expect(caption).not.toMatch(/tenant|Forma de pago|Fecha/);
  });

  it('etiqueta corta del concepto y primer nombre', () => {
    expect(receiptConceptLabel('payment', '3')).toBe('Pago #3');
    expect(receiptConceptLabel('downpayment', 2)).toBe('Enganche #2');
    expect(customerFirstName('  María José ')).toBe('María');
  });
});

describe('PaymentReceiptWhatsappService', () => {
  function createService(
    options: { connected?: boolean; customer?: Record<string, unknown> | null; method?: string } = {},
  ) {
    const receipts = {
      receiptBundle: jest.fn(async () => ({
        kind: 'payment',
        values: {
          organization_name: 'Desarrollos del Mar',
          organization_rfc: 'DMA010101AAA',
          payment_number: '3',
          payment_month: 'diciembre de 2026',
          contract_number: 'CONT-010',
          lot_phrase: 'lote 4, manzana 2',
          property_code: 'L-4',
          amount_paid: '$500.00 USD',
          amount_pending: '$0.00 USD',
          payment_date: '3 de diciembre de 2026',
          customer_name: 'Ana López',
        },
        customer: options.customer === undefined ? { name: 'Ana', phone: '6641745294' } : options.customer,
        filename: 'recibo-3.pdf',
        buffer: Buffer.from('%PDF'),
        logo_data: '',
        pending: 0,
        payment_method: options.method ?? '',
      })),
    };
    let counter = 0;
    const whatsapp = {
      sendBuffer: jest.fn(async (_tenantId: string, _userId: string, input: { phone: string }) => ({
        id: `msg-${++counter}`,
        to_phone: input.phone,
        status: 'queued',
      })),
    };
    const sessions = {
      requireConnected: jest.fn(async () => {
        if (options.connected === false) throw new BadRequestException(WHATSAPP_NOT_CONNECTED_MESSAGE);
        return { session_name: 'erp_org1', status: 'WORKING' };
      }),
    };
    const service = new PaymentReceiptWhatsappService(
      receipts as never,
      whatsapp as never,
      sessions as never,
    );
    return { service, receipts, whatsapp, sessions };
  }

  it('responde "WhatsApp no está conectado" sin generar el recibo', async () => {
    const { service, receipts, whatsapp } = createService({ connected: false });
    await expect(service.send('org-1', 'user-1', 'c-1', 'p-1', {})).rejects.toThrow(
      /WhatsApp no está conectado/,
    );
    await expect(service.send('org-1', 'user-1', 'c-1', 'p-1', {})).rejects.not.toThrow(/tenant/i);
    expect(receipts.receiptBundle).not.toHaveBeenCalled();
    expect(whatsapp.sendBuffer).not.toHaveBeenCalled();
  });

  it('envía la imagen con el saludo y después el PDF, ambos con la referencia del pago', async () => {
    const { service, whatsapp } = createService({ method: 'depósito bancario' });
    const result = await service.send('org-1', 'user-1', 'c-1', 'p-1', {});
    expect(whatsapp.sendBuffer).toHaveBeenCalledTimes(2);
    const image = (whatsapp.sendBuffer.mock.calls[0] as unknown[])[2] as Record<string, unknown>;
    expect(image).toEqual(
      expect.objectContaining({
        phone: '526641745294',
        file_name: 'recibo-3.png',
        mimetype: 'image/png',
        reference_type: 'contract_payment',
        reference_id: 'p-1',
      }),
    );
    expect((image.data as Buffer).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(image.caption).toContain('Hola Ana, 👋');
    expect(image.caption).toContain('pago #3 del contrato CONT-010 (lote 4, manzana 2)');
    expect(image.caption).toContain('Forma de pago: Depósito bancario');
    expect(image.caption).toContain('— Desarrollos del Mar');
    expect(whatsapp.sendBuffer).toHaveBeenNthCalledWith(2, 'org-1', 'user-1', {
      phone: '526641745294',
      data: expect.any(Buffer),
      file_name: 'recibo-3.pdf',
      mimetype: 'application/pdf',
      caption: 'Recibo en PDF · Pago #3',
      reference_type: 'contract_payment',
      reference_id: 'p-1',
    });
    expect(result).toEqual({
      queued: true,
      message_id: 'msg-1',
      sent_to: '526641745294',
      status: 'queued',
      image_sent: true,
    });
  });

  it('usa teléfono y mensaje escritos y marca la referencia de enganche', async () => {
    const { service, whatsapp } = createService();
    await service.send('org-1', 'user-1', 'c-1', 'p-9', { phone: '664 000 1111', message: ' Gracias ' }, 'downpayment');
    expect(whatsapp.sendBuffer).toHaveBeenNthCalledWith(
      1,
      'org-1',
      'user-1',
      expect.objectContaining({
        phone: '526640001111',
        mimetype: 'image/png',
        caption: 'Gracias',
        reference_type: 'contract_downpayment_payment',
        reference_id: 'p-9',
      }),
    );
    expect(whatsapp.sendBuffer).toHaveBeenNthCalledWith(
      2,
      'org-1',
      'user-1',
      expect.objectContaining({
        mimetype: 'application/pdf',
        caption: 'Recibo en PDF · Enganche #3',
        reference_type: 'contract_downpayment_payment',
      }),
    );
  });

  it('rechaza si no hay teléfono escrito ni del cliente', async () => {
    const { service, whatsapp } = createService({ customer: null });
    await expect(service.send('org-1', 'user-1', 'c-1', 'p-1', {})).rejects.toThrow(
      'Indica un teléfono. El cliente no tiene uno registrado.',
    );
    expect(whatsapp.sendBuffer).not.toHaveBeenCalled();
  });

  it('compose devuelve el teléfono del cliente y el texto sugerido', async () => {
    const { service } = createService({ customer: { name: 'Ana', phone: '6641745294', phone_code: '52' } });
    await expect(service.compose('org-1', 'c-1', 'p-1')).resolves.toEqual({
      phone: '526641745294',
      customer_name: 'Ana López',
      caption: [
        'Hola Ana, 👋',
        'Te compartimos el recibo de tu pago #3 del contrato CONT-010 (lote 4, manzana 2).',
        '',
        'Monto: *$500.00 USD*',
        'Fecha: 3 de diciembre de 2026',
        '',
        '¡Gracias por tu pago!',
        '— Desarrollos del Mar',
      ].join('\n'),
      attachment_name: 'recibo-3.pdf',
    });
  });
});
