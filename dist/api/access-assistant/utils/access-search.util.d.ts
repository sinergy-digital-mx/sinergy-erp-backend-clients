export declare function searchBest<T>(items: T[], text: (item: T) => string, search: string): T[];
export declare function pickOne<T>(items: T[], names: (item: T) => string[], show: (item: T) => string, search: string, what: string): T;
