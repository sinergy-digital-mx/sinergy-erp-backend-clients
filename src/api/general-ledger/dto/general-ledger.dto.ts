import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import type { StatementSection, LedgerAccountType } from '../../../entities/general-ledger/ledger-account.entity';
import type { LedgerEntryStatus, LedgerEntryType } from '../../../entities/general-ledger/ledger-entry.entity';
import type { LedgerConcept, LedgerRule, LedgerRuleKey } from '../general-ledger.constants';

const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const ENTRY_TYPES = ['journal', 'income', 'expense'];

export class FiscalQueryDto {
  @IsUUID()
  fiscal_configuration_id: string;
}

export class PeriodDto extends FiscalQueryDto {
  @Matches(PERIOD, { message: 'El periodo debe tener el formato AAAA-MM' })
  period: string;
}

export class GenerateEntriesDto extends PeriodDto {
  /** Sin reglas = todas las encendidas. */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  rules?: LedgerRuleKey[];
}

export class QueryEntriesDto extends PeriodDto {
  @IsOptional()
  @IsIn(ENTRY_TYPES)
  type?: LedgerEntryType;

  @IsOptional()
  @IsIn(['draft', 'posted', 'cancelled'])
  status?: LedgerEntryStatus;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 25;
}

export class EntryLineDto {
  @IsUUID()
  account_id: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  reference?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string | null;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  debit: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  credit: number;

  @IsOptional()
  @IsUUID()
  billing_branch_id?: string | null;
}

export class SaveEntryDto extends FiscalQueryDto {
  @IsIn(ENTRY_TYPES)
  type: LedgerEntryType;

  @Matches(DATE, { message: 'La fecha no es válida' })
  date: string;

  @IsString()
  @Length(1, 200)
  concept: string;

  @IsArray()
  @ArrayMinSize(2, { message: 'La póliza necesita al menos dos movimientos' })
  @ValidateNested({ each: true })
  @Type(() => EntryLineDto)
  lines: EntryLineDto[];
}

export class PostEntriesDto extends FiscalQueryDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID(undefined, { each: true })
  ids: string[];
}

export class CancelEntryDto {
  @IsString()
  @Length(3, 200)
  reason: string;
}

export class SettingsDto extends FiscalQueryDto {
  @IsOptional()
  @IsIn(['purchases', 'inventory'])
  cost_method?: 'purchases' | 'inventory';

  @IsOptional()
  @IsIn(['month', 'year'])
  numbering?: 'month' | 'year';

  @IsOptional()
  @IsIn(['individual', 'single'])
  customer_accounts?: 'individual' | 'single';

  @IsOptional()
  @IsIn(['individual', 'single'])
  vendor_accounts?: 'individual' | 'single';

  @IsOptional()
  @IsObject()
  accounts?: Partial<Record<LedgerConcept, string>>;

  @IsOptional()
  @IsArray()
  rules?: LedgerRule[];
}

export class SaveAccountDto extends FiscalQueryDto {
  @IsString()
  @Matches(/^[A-Za-z0-9][A-Za-z0-9.-]{0,39}$/, { message: 'El código solo admite letras, números, puntos y guiones' })
  code: string;

  @IsString()
  @Length(1, 160)
  name: string;

  @IsOptional()
  @IsUUID()
  parent_id?: string | null;

  @IsIn(['asset', 'liability', 'equity', 'income', 'cost', 'expense'])
  type: LedgerAccountType;

  @IsIn(['debit', 'credit'])
  nature: 'debit' | 'credit';

  @IsOptional()
  @IsIn([
    'revenue',
    'returns',
    'cost',
    'operating_expenses',
    'financial_income',
    'financial_expenses',
    'other_income',
    'other_expenses',
    'income_tax',
  ])
  statement_section?: StatementSection | null;

  @IsOptional()
  @IsString()
  @MaxLength(12)
  sat_code?: string | null;

  @IsBoolean()
  is_postable: boolean;

  @IsBoolean()
  is_active: boolean;
}

export class StatementQueryDto extends FiscalQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year: number;

  /** '1' = suma también los borradores. */
  @IsOptional()
  @IsIn(['0', '1'])
  drafts?: string;
}

/** Meses del reporte. Los saldos iniciales son los del día anterior al primer mes. */
export class AccountMovementsDto extends StatementQueryDto {
  /** Meses 1 a 12, inclusive. */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  from_month: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  to_month: number;
}
