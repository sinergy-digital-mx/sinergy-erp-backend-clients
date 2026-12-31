import { ParsedCfdi } from '../../electronic-invoicing/utils/cfdi-xml.parser';
import type { CreditNoteLine } from '../../../entities/sales-orders/credit-note-request.entity';
export interface InvoiceConceptTax {
    impuesto: string;
    tipoFactor: string;
    rate: number;
    base: number;
    importe: number;
}
export interface CreditableConcept {
    index: number;
    order_folio: string;
    description: string;
    unit: string;
    unit_code: string;
    sat_clave: string;
    quantity: number;
    net: number;
    taxes: InvoiceConceptTax[];
    remaining_quantity: number;
    remaining_base: number;
    remaining_tax: number;
}
export interface CreditNoteLineInput {
    concept: number;
    quantity: number;
    unit_price?: number | null;
}
export interface BuiltCreditNote {
    xml: string;
    subtotal: number;
    tax: number;
    total: number;
}
export declare function decodeXml(value: string): string;
export declare function creditableConcepts(parsed: ParsedCfdi, previous: CreditNoteLine[]): CreditableConcept[];
export declare function currentUnitPrice(concept: CreditableConcept): number;
export declare function creditNoteLine(concept: CreditableConcept, input: CreditNoteLineInput): CreditNoteLine;
export interface ReturnedProduct {
    position: number;
    names: string[];
    unit_price: number;
    ordered: number;
    quantity: number;
}
export declare function matchReturned(concepts: CreditableConcept[], invoicePrices: number[], products: ReturnedProduct[]): {
    lines: CreditNoteLineInput[];
    unmatched: number;
};
export interface CreditNoteCfdiInput {
    series?: string | null;
    folio: string;
    currency: string;
    exchangeRate?: number | null;
    relatedUuid: string;
    parsed: ParsedCfdi;
    concepts: CreditableConcept[];
    lines: CreditNoteLine[];
}
export declare function buildCreditNoteCfdi(input: CreditNoteCfdiInput): BuiltCreditNote;
