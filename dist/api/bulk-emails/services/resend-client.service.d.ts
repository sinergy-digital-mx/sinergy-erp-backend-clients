import type { ResendConfig } from '../../mailer-configuration/interfaces/vendor-config.interface';
import { MailerConfigurationService } from '../../mailer-configuration/services/mailer-configuration.service';
export interface OutgoingEmail {
    to: string;
    subject: string;
    html: string;
    unsubscribe_url: string;
    recipient_id?: string;
}
export type SendOutcome = {
    kind: 'sent';
    ids: Array<string | null>;
} | {
    kind: 'retry' | 'rate' | 'quota_day' | 'quota_month' | 'auth' | 'invalid';
    message: string;
};
export declare class ResendClientService {
    private readonly mailer;
    constructor(mailer: MailerConfigurationService);
    account(tenantId: string): Promise<ResendConfig | null>;
    requireAccount(tenantId: string): Promise<ResendConfig>;
    sendBatch(account: ResendConfig, emails: OutgoingEmail[], key: string): Promise<SendOutcome>;
    sendOne(account: ResendConfig, email: OutgoingEmail, key: string): Promise<SendOutcome>;
    createWebhook(account: ResendConfig, endpoint: string): Promise<{
        id: string;
        secret: string;
    }>;
    deleteWebhook(account: ResendConfig, id: string): Promise<boolean>;
    private payload;
    private call;
    private outcome;
    private message;
}
