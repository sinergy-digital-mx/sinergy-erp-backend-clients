export declare const VERIFY_ISSUES: readonly ["missing", "excess", "qty"];
export type VerifyIssue = (typeof VERIFY_ISSUES)[number];
export declare class ReturnPickLineDto {
    id: string;
    issue: VerifyIssue;
    qty?: number;
}
export declare class ReturnPickTaskDto {
    notes?: string;
    lines: ReturnPickLineDto[];
}
