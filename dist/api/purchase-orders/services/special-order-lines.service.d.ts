import { DataSource } from 'typeorm';
export interface SpecialOrderLine {
    quotation_id: string;
    folio: string;
    quotation_date: string;
    customer_name: string | null;
    product_id: string;
    product_sku: string;
    product_name: string;
    quantity: number;
    uom_name: string | null;
}
export declare class SpecialOrderLinesService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    pending(tenantId: string): Promise<SpecialOrderLine[]>;
}
