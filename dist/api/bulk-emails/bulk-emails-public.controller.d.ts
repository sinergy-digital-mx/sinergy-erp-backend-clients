import type { RawBodyRequest } from '@nestjs/common';
import type { Request, Response } from 'express';
import { BulkEmailEventsService } from './services/bulk-email-events.service';
import { BulkEmailSettingsService } from './services/bulk-email-settings.service';
export declare class BulkEmailsPublicController {
    private readonly events;
    private readonly settings;
    constructor(events: BulkEmailEventsService, settings: BulkEmailSettingsService);
    unsubscribePage(id: string): Promise<string>;
    unsubscribe(id: string, body?: {
        action?: string;
    }): Promise<string>;
    image(id: string, res: Response): Promise<void>;
    event(organizationId: string, req: RawBodyRequest<Request>, id?: string, timestamp?: string, signature?: string): Promise<{
        ok: true;
    }>;
}
