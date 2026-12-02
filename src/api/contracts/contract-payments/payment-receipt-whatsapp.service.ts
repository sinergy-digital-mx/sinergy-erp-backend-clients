import { BadRequestException, Injectable } from '@nestjs/common';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
import { WhatsappSessionService } from '../../whatsapp/services/whatsapp-session.service';
import { SendPaymentReceiptWhatsappDto } from './dto/send-payment-receipt-whatsapp.dto';
import { PaymentReceiptService, ReceiptKind } from './payment-receipt.service';
import {
  buildReceiptWhatsappCaption,
  customerWhatsappPhone,
  resolveReceiptWhatsappPhone,
} from './payment-receipt-whatsapp.util';

/** Tipo de referencia con que se registra el mensaje en whatsapp_messages. */
const REFERENCE_TYPES: Record<ReceiptKind, string> = {
  payment: 'contract_payment',
  downpayment: 'contract_downpayment_payment',
  hoa: 'contract_hoa_payment',
};

/**
 * Envío del recibo de pago (mismo PDF que correo/descarga) por WhatsApp.
 * Usa la cola de WhatsApp, así el mensaje queda en "Últimos mensajes".
 */
@Injectable()
export class PaymentReceiptWhatsappService {
  constructor(
    private readonly receipts: PaymentReceiptService,
    private readonly whatsapp: WhatsappMessageService,
    private readonly sessions: WhatsappSessionService,
  ) {}

  async compose(
    organizationId: string,
    contractId: string,
    paymentId: string,
    kind: ReceiptKind = 'payment',
  ) {
    const bundle = await this.receipts.receiptBundle(organizationId, contractId, paymentId, kind);
    return {
      phone: customerWhatsappPhone(bundle.customer),
      customer_name: bundle.values.customer_name,
      caption: this.caption(kind, bundle.values),
      attachment_name: bundle.filename,
    };
  }

  async send(
    organizationId: string,
    userId: string,
    contractId: string,
    paymentId: string,
    dto: SendPaymentReceiptWhatsappDto,
    kind: ReceiptKind = 'payment',
  ) {
    // Primero la conexión: si no hay sesión activa no se genera el PDF.
    await this.sessions.requireConnected(organizationId);

    const bundle = await this.receipts.receiptBundle(
      organizationId,
      contractId,
      paymentId,
      kind,
      true,
    );
    const destination = resolveReceiptWhatsappPhone(
      dto?.phone,
      bundle.customer,
      process.env.WHATSAPP_DEFAULT_COUNTRY_CODE?.trim(),
    );
    if ('error' in destination) throw new BadRequestException(destination.error);
    if (!bundle.buffer) throw new BadRequestException('No se pudo generar el recibo.');

    const caption = dto?.message?.trim() || this.caption(kind, bundle.values);
    const message = await this.whatsapp.sendBuffer(organizationId, userId, {
      phone: destination.phone,
      data: bundle.buffer,
      file_name: bundle.filename,
      mimetype: 'application/pdf',
      caption,
      reference_type: REFERENCE_TYPES[kind],
      reference_id: paymentId,
    });
    return {
      queued: true,
      message_id: message.id,
      sent_to: message.to_phone,
      status: message.status,
    };
  }

  private caption(
    kind: ReceiptKind,
    values: { payment_number: string; contract_number: string; amount_paid: string },
  ): string {
    return buildReceiptWhatsappCaption({
      kind,
      payment_number: values.payment_number,
      contract_number: values.contract_number,
      amount_paid: values.amount_paid,
    });
  }
}
