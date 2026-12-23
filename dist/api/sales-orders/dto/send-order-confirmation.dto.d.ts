import type { OrderConfirmationDocument } from '../utils/order-confirmation.util';
export declare class ConfirmationWhatsappDto {
    phone?: string;
    group_id?: string;
    group_name?: string;
}
export declare class ConfirmationEmailDto {
    to: string;
}
export declare class SendOrderConfirmationDto {
    whatsapp?: ConfirmationWhatsappDto;
    email?: ConfirmationEmailDto;
    document?: OrderConfirmationDocument;
    remember?: boolean;
}
