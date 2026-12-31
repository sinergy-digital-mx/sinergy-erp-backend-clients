export declare const escapeHtml: (value: string) => string;
export declare const isSafeLink: (url: string) => boolean;
export declare function formatBody(text: string, color: string): string;
export declare const isColor: (value: unknown) => value is string;
export declare function contrast(a: string, b: string): number;
export declare function inkOn(background: string, wanted: string, minimum?: number): string;
