import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
import { WhatsappSessionService } from '../../whatsapp/services/whatsapp-session.service';
import { SendPaymentReceiptWhatsappDto } from './dto/send-payment-receipt-whatsapp.dto';
import { PaymentReceiptService, ReceiptKind } from './payment-receipt.service';
export declare class PaymentReceiptWhatsappService {
    private readonly receipts;
    private readonly whatsapp;
    private readonly sessions;
    private readonly logger;
    constructor(receipts: PaymentReceiptService, whatsapp: WhatsappMessageService, sessions: WhatsappSessionService);
    compose(organizationId: string, contractId: string, paymentId: string, kind?: ReceiptKind): Promise<{
        phone: string;
        customer_name: string;
        caption: string;
        attachment_name: string;
    }>;
    send(organizationId: string, userId: string, contractId: string, paymentId: string, dto: SendPaymentReceiptWhatsappDto, kind?: ReceiptKind): Promise<{
        queued: boolean;
        message_id: string;
        sent_to: string;
        status: string;
        image_sent: boolean;
    }>;
    private caption;
    private imageInput;
    private firstName;
}
