export declare function isValidSignature(secret: string, headers: {
    id?: string;
    timestamp?: string;
    signature?: string;
}, body: string, now?: number): boolean;
