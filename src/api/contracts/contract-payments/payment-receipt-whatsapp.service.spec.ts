import { BadRequestException } from '@nestjs/common';
import { WHATSAPP_NOT_CONNECTED_MESSAGE } from '../../whatsapp/utils/whatsapp-errors';
import { PaymentReceiptWhatsappService } from './payment-receipt-whatsapp.service';
import {
  buildReceiptWhatsappCaption,
  customerWhatsappPhone,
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

  it('arma el texto por defecto según el tipo de pago', () => {
    expect(
      buildReceiptWhatsappCaption({
        kind: 'payment',
        payment_number: '7',
        contract_number: 'CONT-001',
        amount_paid: '$1,250.00 USD',
      }),
    ).toBe('Recibo de pago #7 · CONT-001 · $1,250.00 USD');
    expect(
      buildReceiptWhatsappCaption({ kind: 'downpayment', payment_number: 2, contract_number: '' }),
    ).toBe('Recibo de enganche #2');
  });
});

describe('PaymentReceiptWhatsappService', () => {
  function createService(options: { connected?: boolean; customer?: Record<string, unknown> | null } = {}) {
    const receipts = {
      receiptBundle: jest.fn(async () => ({
        kind: 'payment',
        values: { payment_number: '3', contract_number: 'CONT-010', amount_paid: '$500.00 USD', customer_name: 'Ana' },
        customer: options.customer === undefined ? { phone: '6641745294' } : options.customer,
        filename: 'recibo-3.pdf',
        buffer: Buffer.from('%PDF'),
      })),
    };
    const whatsapp = {
      sendBuffer: jest.fn(async (_tenantId: string, _userId: string, input: { phone: string }) => ({
        id: 'msg-1',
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

  it('envía el PDF al teléfono del cliente con el texto por defecto', async () => {
    const { service, whatsapp } = createService();
    const result = await service.send('org-1', 'user-1', 'c-1', 'p-1', {});
    expect(whatsapp.sendBuffer).toHaveBeenCalledWith('org-1', 'user-1', {
      phone: '526641745294',
      data: expect.any(Buffer),
      file_name: 'recibo-3.pdf',
      mimetype: 'application/pdf',
      caption: 'Recibo de pago #3 · CONT-010 · $500.00 USD',
      reference_type: 'contract_payment',
      reference_id: 'p-1',
    });
    expect(result).toEqual({ queued: true, message_id: 'msg-1', sent_to: '526641745294', status: 'queued' });
  });

  it('usa teléfono y mensaje escritos y marca la referencia de enganche', async () => {
    const { service, whatsapp } = createService();
    await service.send('org-1', 'user-1', 'c-1', 'p-9', { phone: '664 000 1111', message: ' Gracias ' }, 'downpayment');
    expect(whatsapp.sendBuffer).toHaveBeenCalledWith(
      'org-1',
      'user-1',
      expect.objectContaining({
        phone: '526640001111',
        caption: 'Gracias',
        reference_type: 'contract_downpayment_payment',
        reference_id: 'p-9',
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
    const { service } = createService({ customer: { phone: '6641745294', phone_code: '52' } });
    await expect(service.compose('org-1', 'c-1', 'p-1')).resolves.toEqual({
      phone: '526641745294',
      customer_name: 'Ana',
      caption: 'Recibo de pago #3 · CONT-010 · $500.00 USD',
      attachment_name: 'recibo-3.pdf',
    });
  });
});
