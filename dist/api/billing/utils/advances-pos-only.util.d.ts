import { DataSource } from 'typeorm';
export declare const ADVANCES_POS_ONLY_MESSAGE = "Esta raz\u00F3n social maneja los anticipos solo desde Punto de venta.";
export declare function isAdvancesPosOnly(fiscal: {
    advances_pos_only?: boolean | number | null;
} | null | undefined): boolean;
export declare function assertAdvanceActionOutsidePos(dataSource: DataSource, source: 'quotation' | 'sales_order', documentId: string, tenantId: string): Promise<void>;
