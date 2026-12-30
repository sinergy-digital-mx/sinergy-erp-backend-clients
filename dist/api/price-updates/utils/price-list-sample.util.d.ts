import type { AiContentBlock } from '../../ai/services/ai-client.service';
export interface SampleFile {
    name: string;
    mime: string;
    buffer: Buffer;
}
export declare function sampleToContent(file: SampleFile): Promise<AiContentBlock>;
