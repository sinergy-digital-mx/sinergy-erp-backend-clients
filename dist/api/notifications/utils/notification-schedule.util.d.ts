export interface LocalParts {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
}
export declare function isValidSendTime(value: unknown): value is string;
export declare function isValidTimeZone(value: unknown): value is string;
export declare function resolveTimeZone(value?: string | null): string;
export declare function recommendedSendTimes(timesPerDay: number): string[];
export declare function normalizeSendTimes(timesPerDay: number, sendTimes?: unknown): string[];
export declare function localParts(now: Date, timeZone: string): LocalParts;
export declare function localDateKey(now: Date, timeZone: string): string;
export declare function localToday(now: Date, timeZone: string): Date;
export declare function slotKey(dateKey: string, time: string): string;
export declare function latestDueSlot(sendTimes: string[], now: Date, timeZone: string): string | null;
export declare function shouldRunSlot(slot: string | null, lastSlotKey?: string | null): slot is string;
export declare function daysBetweenDateKeys(a: string, b: string): number;
export declare function isRepeatAllowed(lastSentDateKey: string | null | undefined, todayKey: string, repeatEveryDays: number): boolean;
export declare function scheduleSummary(sendTimes: string[]): string;
export declare function manualSlotKey(now: Date, timeZone: string): string;
