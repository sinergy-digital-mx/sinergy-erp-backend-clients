interface PageInput {
    state: 'ask' | 'done' | 'back' | 'test' | 'missing';
    email?: string;
    company?: string;
    color?: string;
}
export declare function unsubscribePage({ state, email, company, color }: PageInput): string;
export {};
