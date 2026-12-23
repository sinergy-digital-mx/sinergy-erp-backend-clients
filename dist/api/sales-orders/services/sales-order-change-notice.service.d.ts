import { DataSource } from 'typeorm';
import { WhatsappSessionService } from '../../whatsapp/services/whatsapp-session.service';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
export declare class SalesOrderChangeNoticeService {
    private readonly dataSource;
    private readonly whatsapp;
    private readonly settings;
    private readonly sessions;
    private readonly logger;
    constructor(dataSource: DataSource, whatsapp: WhatsappMessageService, settings: SalesOrderCreationSettingsService, sessions: WhatsappSessionService);
    groups(tenantId: string): Promise<{
        data: {
            id: string;
            name: string;
        }[];
    }>;
    send(orderId: string, summary: string[], group: {
        id: string;
        name?: string;
    }, tenantId: string, userId: string): Promise<{
        sent: boolean;
        message?: string;
    }>;
}
