export declare const PUBLIC_RFC = "XAXX010101000";
export declare const PUBLIC_NAME = "PUBLICO EN GENERAL";
export declare const PUBLIC_REGIMEN = "616";
export declare const PUBLIC_USO_CFDI = "S01";
export interface AdvanceReceptorCustomer {
    name?: string | null;
    lastname?: string | null;
    company_name?: string | null;
    fiscal_rfc?: string | null;
    fiscal_razon_social?: string | null;
    fiscal_postal_code?: string | null;
    fiscal_person_type?: string | null;
    fiscal_regimen?: string | null;
}
export interface AdvanceReceptor {
    rfc: string;
    nombre: string;
    regimen: string;
    postalCode: string;
    generic: boolean;
}
export declare function isGenericRfc(rfc: string | null | undefined): boolean;
export declare function resolveAdvanceReceptor(customer: AdvanceReceptorCustomer | null | undefined, lugarExpedicion: string, options?: {
    walkIn?: boolean;
    walkInName?: string | null;
    forcePublic?: boolean;
}): AdvanceReceptor;
