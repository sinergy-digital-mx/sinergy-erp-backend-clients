export type OrderConfirmationDocument = 'invoice' | 'remission' | 'order';
export declare const CONFIRMATION_DOCUMENT_LABEL: Record<OrderConfirmationDocument, string>;
export interface OrderConfirmationCard {
    folio: string;
    customerName: string;
    issuerName: string;
    deliveryLabel: string;
    lines: {
        name: string;
        quantity: string;
    }[];
    document: OrderConfirmationDocument;
    documentFolio: string | null;
}
export declare function buildOrderConfirmationSvg(card: OrderConfirmationCard): string;
export declare function buildOrderConfirmationCaption(card: OrderConfirmationCard): string;
export declare function buildOrderConfirmationSubject(card: OrderConfirmationCard): string;
export declare function buildOrderConfirmationEmail(card: OrderConfirmationCard, withImage: boolean): string;
