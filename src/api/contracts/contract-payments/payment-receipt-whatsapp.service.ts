import { BadRequestException, HttpException, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
import { WhatsappSessionService } from '../../whatsapp/services/whatsapp-session.service';
import { SendPaymentReceiptWhatsappDto } from './dto/send-payment-receipt-whatsapp.dto';
import { PaymentReceiptService, ReceiptKind } from './payment-receipt.service';
import { ReceiptImageInput, renderPaymentReceiptImage } from './payment-receipt-image.util';
import {
  buildReceiptWhatsappCaption,
  customerFirstName,
  customerWhatsappPhone,
  receiptConceptLabel,
  resolveReceiptWhatsappPhone,
} from './payment-receipt-whatsapp.util';

type ReceiptBundle = Awaited<ReturnType<PaymentReceiptService['receiptBundle']>>;

/** Tipo de referencia con que se registra el mensaje en whatsapp_messages. */
const REFERENCE_TYPES: Record<ReceiptKind, string> = {
  payment: 'contract_payment',
  downpayment: 'contract_downpayment_payment',
  hoa: 'contract_hoa_payment',
};

/**
 * Envío del recibo de pago por WhatsApp: primero una imagen del recibo con un
 * texto amable (saludo y razón social) y después el mismo PDF de correo/descarga.
 * Usa la cola de WhatsApp (en orden por sesión), así ambos quedan en "Últimos mensajes".
 */
@Injectable()
export class PaymentReceiptWhatsappService {
  private readonly logger = new Logger(PaymentReceiptWhatsappService.name);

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
      caption: this.caption(bundle),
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
    // Paso en curso: si algo truena, el error dice dónde (antes solo "Internal server error").
    let step = 'revisar la conexión';
    try {
      // Primero la conexión: si no hay sesión activa no se genera el PDF.
      await this.sessions.requireConnected(organizationId);

      step = 'generar el PDF del recibo';
      const bundle = await this.receipts.receiptBundle(
        organizationId,
        contractId,
        paymentId,
        kind,
        true,
      );
      step = 'validar el teléfono';
      const destination = resolveReceiptWhatsappPhone(
        dto?.phone,
        bundle.customer,
        process.env.WHATSAPP_DEFAULT_COUNTRY_CODE?.trim(),
      );
      if ('error' in destination) throw new BadRequestException(destination.error);
      if (!bundle.buffer) throw new BadRequestException('No se pudo generar el recibo.');

      const caption = dto?.message?.trim() || this.caption(bundle);
      const reference = { reference_type: REFERENCE_TYPES[kind], reference_id: paymentId };
      step = 'generar la imagen del recibo';
      let image: Buffer | null = null;
      try {
        image = renderPaymentReceiptImage(this.imageInput(bundle));
      } catch (err) {
        // La imagen es opcional: si falla se manda solo el PDF.
        this.logger.warn(`No se pudo generar la imagen del recibo: ${(err as Error)?.message}`);
        image = null;
      }

      // Con imagen: imagen + texto, luego el PDF con una línea corta.
      // Sin imagen (resvg no disponible): solo el PDF con el texto, como antes.
      step = 'encolar el mensaje';
      const first = await this.whatsapp.sendBuffer(organizationId, userId, image
        ? {
            phone: destination.phone,
            data: image,
            file_name: bundle.filename.replace(/\.pdf$/i, '.png'),
            mimetype: 'image/png',
            caption,
            ...reference,
          }
        : {
            phone: destination.phone,
            data: bundle.buffer,
            file_name: bundle.filename,
            mimetype: 'application/pdf',
            caption,
            ...reference,
          });
      if (image) {
        step = 'encolar el PDF';
        await this.whatsapp.sendBuffer(organizationId, userId, {
          phone: destination.phone,
          data: bundle.buffer,
          file_name: bundle.filename,
          mimetype: 'application/pdf',
          caption: `Recibo en PDF · ${receiptConceptLabel(kind, bundle.values.payment_number)}`,
          ...reference,
        });
      }
      return {
        queued: true,
        message_id: first.id,
        sent_to: first.to_phone,
        status: first.status,
        image_sent: !!image,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const detail = (err as Error)?.message || String(err);
      this.logger.error(`Recibo por WhatsApp falló al ${step}: ${detail}`, (err as Error)?.stack);
      throw new InternalServerErrorException(`No se pudo enviar por WhatsApp (al ${step}): ${detail}`);
    }
  }

  /** Texto por defecto (el que muestra el diálogo y se usa si no se edita). */
  private caption(bundle: ReceiptBundle): string {
    const { values } = bundle;
    return buildReceiptWhatsappCaption({
      kind: bundle.kind,
      first_name: this.firstName(bundle),
      payment_number: values.payment_number,
      contract_number: values.contract_number,
      lot: values.lot_phrase || values.property_code,
      amount_paid: values.amount_paid,
      payment_date: values.payment_date,
      payment_method: bundle.payment_method,
      organization_name: values.organization_name,
    });
  }

  private imageInput(bundle: ReceiptBundle): ReceiptImageInput {
    const { values } = bundle;
    const concept = receiptConceptLabel(bundle.kind, values.payment_number);
    return {
      kind: bundle.kind,
      organizationName: values.organization_name,
      organizationRfc: values.organization_rfc || null,
      logoData: bundle.logo_data || null,
      customerName: values.customer_name,
      amountPaid: values.amount_paid,
      concept: values.payment_month ? `${concept} · ${values.payment_month}` : concept,
      contractNumber: values.contract_number,
      lot: values.lot_phrase || values.property_code || null,
      paymentDate: values.payment_date,
      paymentMethod: bundle.payment_method || null,
      pendingAmount: bundle.pending > 0 ? values.amount_pending : null,
    };
  }

  private firstName(bundle: ReceiptBundle): string {
    const name = customerFirstName(bundle.customer?.name);
    if (name) return name;
    return bundle.values.customer_name === 'cliente' ? '' : customerFirstName(bundle.values.customer_name);
  }
}
