import { DataSource } from 'typeorm';
import { S3Service } from '../../../common/services/s3.service';
import { PriceUpdateDataService } from './price-update-data.service';
import { PriceListVersionsService } from './price-list-versions.service';
export interface PriceListExportRow {
    category: string;
    code: string;
    name: string;
    uom: string;
    price: number;
    price_with_taxes: number;
}
export interface PriceListExportData {
    version: {
        id: string;
        number: number;
        name: string;
        status: string;
        valid_from: string | null;
        valid_to: string | null;
    };
    list: {
        id: string;
        name: string;
        label: string;
    };
    company: {
        name: string;
        logo: string | null;
    };
    rows: PriceListExportRow[];
    has_taxes: boolean;
}
export interface PriceListFile {
    filename: string;
    mime: string;
    buffer: Buffer;
}
export declare class PriceListExportService {
    private readonly dataSource;
    private readonly versions;
    private readonly data;
    private readonly s3Service;
    private readonly fonts;
    constructor(dataSource: DataSource, versions: PriceListVersionsService, data: PriceUpdateDataService, s3Service: S3Service);
    build(tenantId: string, versionId: string, listId: string, format: 'pdf' | 'xlsx', options?: {
        withLogo?: boolean;
    }): Promise<PriceListFile>;
    render(exportData: PriceListExportData, format: 'pdf' | 'xlsx'): Promise<PriceListFile>;
    loadData(tenantId: string, versionId: string, listId: string, withLogo?: boolean): Promise<PriceListExportData>;
    fileBase(exportData: PriceListExportData): string;
    private toPdf;
    private toXlsx;
    private loadCompany;
}
export declare function shortDate(value: string | null): string;
export declare function validityText(from: string | null, to: string | null): string;
