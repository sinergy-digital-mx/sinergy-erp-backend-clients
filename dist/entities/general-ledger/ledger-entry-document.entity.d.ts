import type { LedgerSourceType } from '../../api/general-ledger/general-ledger.constants';
import { LedgerEntry } from './ledger-entry.entity';
export declare class LedgerEntryDocument {
    id: string;
    entry_id: string;
    entry: LedgerEntry;
    source_type: LedgerSourceType;
    source_id: string;
    active_key: number | null;
    date: string;
    folio: string | null;
    invoice_folio: string | null;
    uuid: string | null;
    rfc: string | null;
    name: string | null;
    total: number;
}
