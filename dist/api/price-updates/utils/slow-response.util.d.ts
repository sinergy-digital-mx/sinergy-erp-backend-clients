interface StreamResponse {
    status(code: number): StreamResponse;
    json(body: unknown): unknown;
    setHeader(name: string, value: string): unknown;
    write(chunk: string): unknown;
    end(chunk?: string): unknown;
    on(event: 'close', listener: () => void): unknown;
}
export declare function sendSlowJson(res: StreamResponse, work: Promise<object>, beatMs?: number): Promise<void>;
export {};
