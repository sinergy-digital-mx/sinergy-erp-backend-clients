export interface MatchMovement {
    id: string;
    date: string;
    amount: number;
    text: string;
}
export interface MatchCandidate {
    entry_id: string;
    date: string;
    amount: number;
    text: string;
}
export declare const daysBetween: (a: string, b: string) => number;
export declare function commonWords(a: string, b: string): number;
export declare function matchMovements(movements: MatchMovement[], candidates: MatchCandidate[], available: Map<string, number>): Map<string, string>;
