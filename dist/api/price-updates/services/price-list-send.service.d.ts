import { DataSource } from 'typeorm';
import { MailerConfigurationService } from '../../mailer-configuration/services/mailer-configuration.service';
import { QueryRecipientsDto, SendPriceListDto } from '../dto/price-list-version.dto';
import { PriceListExportService, PriceListFile } from './price-list-export.service';
import { PriceListFormatService } from './price-list-format.service';
import type { PriceListLayout } from '../utils/price-list-layout.util';
import { CurrentVersion, PriceListVersionsService, VersionRef } from './price-list-versions.service';
import { PriceListView, PriceUpdateDataService } from './price-update-data.service';
type FormatFile = PriceListLayout['file'];
export interface PriceListCard extends PriceListView {
    product_count: number;
    customer_count: number;
    missing_email: number;
    version: (CurrentVersion & {
        expired: boolean;
    }) | null;
    draft: VersionRef | null;
    last_sent_at: string | null;
    sent_count: number;
    has_format: boolean;
    format_file: FormatFile | null;
    customer_formats: number;
}
export interface RecipientView {
    customer_id: string;
    name: string;
    email: string | null;
    additional_email: string | null;
    assigned: boolean;
    last_sent_at: string | null;
    is_current: boolean;
    format_file: FormatFile | null;
}
export interface SendLogView {
    id: string;
    price_list_id: string;
    price_list_name: string | null;
    version_name: string | null;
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
    private readonly data;
    private readonly exporter;
    private readonly formats;
    private readonly mailer;
    constructor(dataSource: DataSource, versions: PriceListVersionsService, data: PriceUpdateDataService, exporter: PriceListExportService, formats: PriceListFormatService, mailer: MailerConfigurationService);
    overview(tenantId: string): Promise<PriceListCard[]>;
    recipients(tenantId: string, listId: string, query: QueryRecipientsDto): Promise<{
        assigned: RecipientView[];
        results: RecipientView[];
    }>;
    logs(tenantId: string): Promise<SendLogView[]>;
    download(tenantId: string, listId: string, format: 'pdf' | 'xlsx', customerId: string | null, userId: string | null): Promise<PriceListFile>;
    logDownload(tenantId: string, versionId: string | null, listId: string, format: string, userId: string | null): Promise<void>;
    send(tenantId: string, listId: string, userId: string | null, dto: SendPriceListDto): Promise<SendResult>;
    private resolveTransport;
    private customerNames;
}
export {};
