export interface AudienceCandidate {
    source: 'customer' | 'lead' | 'extra';
    source_id: string | null;
    email: string | null;
    name: string | null;
    lastname?: string | null;
    company?: string | null;
    origin?: string | null;
}
export interface AudienceMember {
    source: AudienceCandidate['source'];
    source_id: string | null;
    email: string;
    first_name: string;
    full_name: string;
    company: string;
}
export interface AudienceSummary {
    total: number;
    customers: number;
    leads: number;
    extra: number;
    without_email: number;
    invalid: number;
    duplicated: number;
    suppressed: number;
    lead_origins: Array<{
        origin: string;
        count: number;
    }>;
}
export declare function tidyName(value: string | null | undefined): string;
export declare function buildAudience(candidates: readonly AudienceCandidate[], suppressed: ReadonlySet<string>): {
    members: AudienceMember[];
    summary: AudienceSummary;
};
