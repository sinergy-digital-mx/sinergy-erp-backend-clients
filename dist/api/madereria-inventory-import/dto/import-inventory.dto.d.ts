import { type StockMode } from '../madereria-inventory-import.constants';
export declare class ImportMadereriaInventoryDto {
    fiscal_configuration_id: string;
    billing_branch_id: string;
    warehouse_id: string;
    stock_mode?: StockMode;
}
