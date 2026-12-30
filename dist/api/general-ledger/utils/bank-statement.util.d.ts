export interface StatementRow {
    date: string;
    description: string;
    reference: string | null;
    amount: number;
    balance: number | null;
}
export declare function parseMoney(value: unknown): number | null;
export declare function parseBankDate(value: unknown): string | null;
export declare function readSheet(buffer: Buffer): StatementRow[];
export declare function oldestFirst(rows: StatementRow[]): StatementRow[];
export declare function brokenBalances(rows: StatementRow[]): number;
export declare function fingerprints(rows: StatementRow[]): string[];
export declare const STATEMENT_SCHEMA: {
    type: string;
    additionalProperties: boolean;
    required: string[];
    properties: {
        movements: {
            type: string;
            items: {
                type: string;
                additionalProperties: boolean;
                required: string[];
                properties: {
                    date: {
                        type: string;
                        description: string;
                    };
                    description: {
                        type: string;
                    };
                    reference: {
                        type: string;
                        description: string;
                    };
                    deposit: {
                        type: string;
                        description: string;
                    };
                    withdrawal: {
                        type: string;
                        description: string;
                    };
                    balance: {
                        type: string[];
                        description: string;
                    };
                };
            };
        };
    };
};
export declare const STATEMENT_INSTRUCTIONS: string;
export interface AiStatement {
    movements: Array<{
        date: string;
        description: string;
        reference: string;
        deposit: number;
        withdrawal: number;
        balance: number | null;
    }>;
}
export declare function fromAi(raw: AiStatement): StatementRow[];
