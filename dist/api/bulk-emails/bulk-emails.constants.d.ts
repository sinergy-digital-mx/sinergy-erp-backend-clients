export declare const publicApiBase: () => string;
export declare const RESEND_API = "https://api.resend.com";
export declare const BATCH_SIZE = 100;
export declare const BATCHES_PER_TICK = 5;
export declare const MAX_RECIPIENTS = 20000;
export declare const MAX_ATTEMPTS = 10;
export declare const BATCH_RETRY_HOURS = 23;
export declare const EMAIL_PATTERN: RegExp;
export declare const BOUNCE_LIMIT: {
    minSent: number;
    rate: number;
};
export declare const COMPLAINT_LIMIT: {
    count: number;
    rate: number;
};
export declare const TRACKED_EVENTS: string[];
