export interface PublicLeadForm {
    key: string;
    tenantId: string;
    source: string;
    originsEnv: string;
    turnstileSecretEnv: string;
}
export declare const PUBLIC_LEAD_FORMS: PublicLeadForm[];
export declare const findPublicLeadForm: (key: string | undefined) => PublicLeadForm | undefined;
export declare const allowedOriginsFor: (form: PublicLeadForm) => string[];
export declare const allPublicLeadOrigins: () => string[];
export declare const PUBLIC_LEAD_LIMITS: {
    perIpWindowMs: number;
    perIpMax: number;
    perIpDailyMax: number;
    perEmailDailyMax: number;
    minFillMs: number;
    maxFillMs: number;
    maxLinksInMessage: number;
};
