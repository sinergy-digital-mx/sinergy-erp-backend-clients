import { ParsedCfdi } from './cfdi-xml.parser';
export interface PaymentComplementParty {
    rfc: string;
    nombre: string;
    regimen: string;
    postalCode: string;
}
export interface PaymentComplementTax {
    impuesto: '002' | '003';
    tipoFactor: 'Tasa' | 'Exento';
    tasaOCuota: string;
    base: number;
    importe: number;
}
export interface PaymentComplementPayment {
    amount: number;
    paymentDate: string;
    formaPago: string;
    reference?: string | null;
}
export interface PaymentComplementInput {
    series?: string | null;
    folio: string;
    fecha: string;
    lugarExpedicion: string;
    emisor: {
        rfc: string;
        nombre: string;
        regimen: string;
    };
    receptor: PaymentComplementParty;
    related: {
        uuid: string;
        serie?: string | null;
        folio?: string | null;
        moneda: string;
        total: number;
        fecha: string;
    };
    taxes: PaymentComplementTax[];
    objetoImp: '01' | '02';
    payments: PaymentComplementPayment[];
}
export interface BuiltPaymentComplement {
    xml: string;
    amount: number;
}
export declare function buildPaymentComplementXml(input: PaymentComplementInput): BuiltPaymentComplement;
type ComplementHeader = Pick<PaymentComplementInput, 'series' | 'folio' | 'fecha' | 'lugarExpedicion' | 'emisor' | 'receptor'>;
export interface PaidDocument {
    uuid: string;
    serie?: string | null;
    folio?: string | null;
    moneda: 'MXN' | 'USD';
    total: number;
    fecha: string;
    parcialidad: number;
    saldoAnterior: number;
    pagado: number;
    pagadoEnMonedaPago: number;
    taxes: PaymentComplementTax[];
    objetoImp: '01' | '02';
}
export interface DocumentsPayment {
    paymentDate: string;
    formaPago: string;
    reference?: string | null;
    currency: 'MXN' | 'USD';
    exchangeRate?: number | null;
    documents: PaidDocument[];
}
export declare function buildPaymentsComplementXml(input: ComplementHeader & {
    payments: DocumentsPayment[];
}): {
    xml: string;
    amountMxn: number;
};
export declare function paymentComplementFecha(now?: Date): string;
export declare function formaPagoFromSalesMethod(method: string | null | undefined): string | null;
export declare function taxesFromIncomeCfdi(cfdi: ParsedCfdi): {
    objetoImp: '01' | '02';
    taxes: PaymentComplementTax[];
};
export interface PaymentComplementPdfDocument {
    uuid: string;
    serie: string;
    folio: string;
    moneda: string;
    equivalencia: string;
    tipoCambio: string;
    parcialidad: string;
    saldoAnterior: string;
    pagado: string;
    saldo: string;
}
export interface PaymentComplementPdfPayment {
    fecha: string;
    formaPago: string;
    moneda: string;
    tipoCambio: string;
    monto: string;
    operacion: string;
    documentos: PaymentComplementPdfDocument[];
}
export declare function readPaymentComplement(xml: string): PaymentComplementPdfPayment[];
export declare function resolveFechaPago(paymentDate: string, relatedFecha: string, comprobanteFecha: string): string;
export {};
