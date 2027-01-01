import { DataSource } from 'typeorm';
import { PermissionService } from '../../rbac/services/permission.service';
import { S3Service } from '../../../common/services/s3.service';
import type { AssistantChart } from '../utils/assistant-chart.util';
import { AssistantMetricsService } from './assistant-metrics.service';
export interface AssistantCaller {
    tenantId: string;
    userId: string;
    name: string;
}
export type AssistantAction = {
    type: 'create_driver';
    data: {
        first_name: string;
        last_name: string;
        email: string;
        phone: string;
        driver_license_number: string;
        driver_rfc: string;
    };
} | {
    type: 'navigate';
    label: string;
    url: string;
    query?: Record<string, string>;
} | AssistantChart | {
    type: 'send_whatsapp';
    message: string;
    attachment_number: number;
    recipients: Array<{
        customer_id: string | null;
        name: string;
        detail: string;
        phones: Array<{
            label: string;
            number: string;
        }>;
        search: string;
    }>;
} | {
    type: 'assign_product_photo';
    image_number: number;
    products: Array<{
        id: string;
        name: string;
        sku: string;
        search: string;
        photo_url: string | null;
        suggested: boolean;
    }>;
};
export interface ToolRunResult {
    content: unknown;
    action?: AssistantAction;
}
export declare class AssistantToolsService {
    private readonly dataSource;
    private readonly permissions;
    private readonly s3;
    private readonly metrics;
    private readonly logger;
    constructor(dataSource: DataSource, permissions: PermissionService, s3: S3Service, metrics: AssistantMetricsService);
    private readonly tools;
    available(caller: AssistantCaller): Promise<{
        name: string;
        description: string;
        input_schema: Record<string, unknown>;
    }[]>;
    run(caller: AssistantCaller, name: string, input: Record<string, unknown>): Promise<ToolRunResult>;
    allowed(caller: AssistantCaller, entity: string, action: string): Promise<boolean>;
    private can;
    private salesSummary;
    private findSalesOrders;
    private getSalesOrder;
    private findCustomers;
    private similarCustomersHint;
    private findProducts;
    private correctSearch;
    private productRows;
    private prepareWhatsapp;
    private prepareProductPhoto;
    private listDrivers;
    private prepareDriver;
    private startSalesOrder;
}
