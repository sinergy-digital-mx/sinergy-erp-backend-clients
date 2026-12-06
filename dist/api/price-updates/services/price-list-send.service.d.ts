import { DataSource } from 'typeorm';
import { MailerConfigurationService } from '../../mailer-configuration/services/mailer-configuration.service';
import { QueryRecipientsDto, SendPriceListDto } from '../dto/price-list-version.dto';
import { PriceListExportService } from './price-list-export.service';
import { PriceListVersionsService } from './price-list-versions.service';
export interface RecipientView {
    customer_id: string;
    name: string;
    email: string | null;
    additional_email: string | null;
    assigned: boolean;
    last_sent_at: string | null;
}
export interface SendLogView {
    id: string;
    price_list_id: string;
    price_list_name: string | null;
    customer_id: string | null;
    customer_name: string | null;
    channel: 'email' | 'download';
    formats: string;
    to_email: string | null;
    subject: string | null;
    status: 'sent' | 'failed';
    error_message: string | null;
    sent_by_name: string | null;
    sent_at: string;
}
export interface SendResult {
    sent: number;
    failed: number;
    results: Array<{
        email: string;
        customer_id: string | null;
        status: 'sent' | 'failed';
        error: string | null;
    }>;
}
export declare class PriceListSendService {
    private readonly dataSource;
    private readonly versions;
    private readonly exporter;
    private readonly mailer;
    constructor(dataSource: DataSource, versions: PriceListVersionsService, exporter: PriceListExportService, mailer: MailerConfigurationService);
    recipients(tenantId: string, versionId: string, query: QueryRecipientsDto): Promise<{
        assigned: RecipientView[];
        results: RecipientView[];
    }>;
    logs(tenantId: string, versionId: string): Promise<SendLogView[]>;
    logDownload(tenantId: string, versionId: string, listId: string, format: string, userId: string | null): Promise<void>;
    send(tenantId: string, versionId: string, userId: string | null, dto: SendPriceListDto): Promise<SendResult>;
    private resolveTransport;
    private customerNames;
}
