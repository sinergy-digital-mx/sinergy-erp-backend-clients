export declare class SlidingWindowLimiter {
    private readonly hits;
    hit(key: string, windowMs: number, max: number, now?: number): boolean;
    private prune;
}
export type SpamVerdict = {
    spam: false;
} | {
    spam: true;
    reason: string;
};
export declare function checkSpam(input: {
    website?: string;
    started_at: number;
    message: string;
    name: string;
}, now?: number): SpamVerdict;
export declare function splitFullName(full: string): {
    name: string;
    lastname: string;
};
export declare function normalizePhone(raw?: string): {
    phone: string;
    code: string;
    country: string;
};
