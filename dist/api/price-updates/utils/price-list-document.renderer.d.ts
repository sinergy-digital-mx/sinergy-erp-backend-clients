import * as ExcelJS from 'exceljs';
import { PriceListDocument } from './price-list-layout.util';
export declare function documentToPdf(doc: PriceListDocument, logo: string | null, footer: string): Record<string, unknown>;
export declare function fitColumns(doc: PriceListDocument, room: number): {
    size: number;
    widths: number[];
};
export declare function documentToSheet(doc: PriceListDocument, workbook: ExcelJS.Workbook, sheet: ExcelJS.Worksheet, logo: string | null): void;
