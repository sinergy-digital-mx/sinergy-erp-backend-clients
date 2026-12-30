import { DataSource } from 'typeorm';
import { PayableBucket, PayableItem } from '../utils/payables.util';
import { LedgerSetupService } from './ledger-setup.service';
export interface PayableVendor {
    key: string;
    vendor_id: string | null;
    name: string;
    rfc: string | null;
    pending: number;
    pending_usd: number;
    overdue: number;
    buckets: Record<PayableBucket, number>;
    ledger_balance: number | null;
    items: PayableItem[];
}
export declare class LedgerPayablesService {
    private readonly dataSource;
    private readonly setup;
    constructor(dataSource: DataSource, setup: LedgerSetupService);
    list(tenantId: string, fiscalId: string): Promise<{
        today: string;
        vendors: {
            items: PayableItem[];
            overdue: number;
            pending: number;
            pending_usd: number;
            buckets: Record<PayableBucket, number>;
            key: string;
            vendor_id: string | null;
            name: string;
            rfc: string | null;
            ledger_balance: number | null;
        }[];
        summary: {
            pending: number;
            pending_usd: number;
            overdue: number;
            buckets: Record<PayableBucket, number>;
            cash_invoices: {
                count: number;
                total: number;
                late: number;
            };
        };
    }>;
    exportExcel(tenantId: string, fiscalId: string, key?: string): Promise<{
        buffer: Buffer<ArrayBufferLike>;
        filename: string;
    }>;
    private purchases;
    private invoices;
    private balances;
}
