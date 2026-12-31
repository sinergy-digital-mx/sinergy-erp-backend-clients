import { DataSource } from 'typeorm';
import { BulkEmailSettingsService } from './bulk-email-settings.service';
import { ResendClientService } from './resend-client.service';
export declare class BulkEmailSenderService {
    private readonly db;
    private readonly resend;
    private readonly settings;
    private readonly logger;
    private running;
    constructor(db: DataSource, resend: ResendClientService, settings: BulkEmailSettingsService);
    scheduled(): Promise<void>;
    tick(): Promise<void>;
    private process;
    private nextBatch;
    private batchRows;
    private settle;
    private sendOneByOne;
    private markSent;
    private release;
    private stop;
    private wait;
    private isHurtingReputation;
    private render;
}
