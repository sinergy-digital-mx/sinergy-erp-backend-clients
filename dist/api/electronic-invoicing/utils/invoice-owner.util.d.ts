export declare const GENERIC_RFCS: string[];
export interface CfdiParties {
    uuid: string | null;
    type: string;
    folio: string;
    issuer_rfc: string;
    issuer_name: string;
    receiver_rfc: string;
    receiver_name: string;
    total: number;
}
export interface Party {
    rfc: string;
    name: string;
}
export declare const cleanRfc: (value: unknown) => string;
export declare function readParties(raw: string): CfdiParties | null;
export declare function rfcsIn(text: string): string[];
