import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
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
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import type { StatementSection, LedgerAccountType } from '../../../entities/general-ledger/ledger-account.entity';
import type { LedgerEntryStatus, LedgerEntryType } from '../../../entities/general-ledger/ledger-entry.entity';
import type { LedgerFilingKind } from '../../../entities/general-ledger/ledger-filing.entity';
import { AgentConfirmDto, AgentTurnDto } from '../../ai/dto/agent.dto';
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

/** Tarjetas del agente de IA: lo que llega al confirmar. */
export class AgentEntryDto extends SaveEntryDto {
  @IsOptional()
  @IsUUID()
  entry_id?: string;
}

export class AgentEntryIdDto extends FiscalQueryDto {
  @IsUUID()
  entry_id: string;
}

export class AgentCancelDto extends AgentEntryIdDto {
  @IsString()
  @Length(3, 200)
  reason: string;
}

export class AgentPostDto extends PostEntriesDto {
  @ArrayMaxSize(200)
  declare ids: string[];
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

  @IsOptional()
  @IsBoolean()
  auto_generate?: boolean;
}

export class RepeatEntryDto {
  @IsBoolean()
  repeat: boolean;
}

export class TaxProfileDto extends FiscalQueryDto {
  @IsInt()
  @Min(2000)
  @Max(2100)
  year: number;

  /** null = todavía no se tiene. */
  @ValidateIf((dto: TaxProfileDto) => dto.profit_coefficient !== null)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1, { message: 'El coeficiente va de 0 a 1, por ejemplo 0.0850' })
  profit_coefficient: number | null;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  tax_losses: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  vat_credit: number;
}

const FILING_KINDS: LedgerFilingKind[] = ['monthly_taxes', 'diot', 'catalog', 'trial_balance', 'annual'];

export class FilingDto extends PeriodDto {
  @IsIn(FILING_KINDS)
  kind: LedgerFilingKind;

  @Matches(DATE, { message: 'La fecha no es válida' })
  filed_on: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  reference?: string | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  amount?: number | null;
}

export class RemoveFilingDto extends PeriodDto {
  @IsIn(FILING_KINDS)
  kind: LedgerFilingKind;
}

export class SatFileDto extends PeriodDto {
  @IsIn(['catalog', 'trial_balance', 'diot', 'entries'])
  kind: 'catalog' | 'trial_balance' | 'diot' | 'entries';

  /** Solo para las pólizas: por qué las pidió el SAT. AF y FC llevan número de orden; DE y CO, de trámite. */
  @ValidateIf((dto) => dto.kind === 'entries')
  @IsIn(['AF', 'FC', 'DE', 'CO'], { message: 'Elige por qué pidió el SAT las pólizas' })
  request_type?: 'AF' | 'FC' | 'DE' | 'CO';

  @ValidateIf((dto) => dto.kind === 'entries')
  @IsString()
  @MaxLength(20)
  request_number?: string;
}

/** Lee el texto original: la conversión automática vuelve true cualquier texto, hasta 'false'. */
const formBoolean = ({ obj, key }: { obj: Record<string, unknown>; key: string }) => String(obj[key]) === 'true';

/** Va junto con los archivos .cer y .key de la e.firma. */
export class SatConnectionDto extends FiscalQueryDto {
  @IsString()
  @Length(1, 200, { message: 'Escribe la contraseña de la e.firma' })
  password: string;

  @Matches(DATE, { message: 'Elige desde qué día traer facturas' })
  since: string;

  @Transform(formBoolean)
  @IsBoolean()
  auto_draft: boolean;
}

export class SatConnectionOptionsDto extends FiscalQueryDto {
  @IsBoolean()
  auto_draft: boolean;
}

export class ReceivedUuidsDto extends FiscalQueryDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(60, { message: 'Elige hasta 60 facturas a la vez' })
  @IsUUID(undefined, { each: true })
  uuids: string[];
}

export class DismissReceivedDto extends ReceivedUuidsDto {
  @IsBoolean()
  dismissed: boolean;
}

/** Va junto con los XML; `items` es un JSON con lo que se eligió para cada factura. */
export class SaveExpensesDto extends FiscalQueryDto {
  @IsString()
  @MaxLength(60000)
  items: string;
}

export interface ExpenseChoice {
  uuid: string;
  account_id: string;
  paid_with: 'bank' | 'cash';
  paid_on: string;
  operation: string;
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

/** Mensaje al agente de IA de Contabilidad, con lo que está abierto en pantalla. */
export class LedgerAgentTurnDto extends AgentTurnDto {
  @IsUUID()
  fiscal_configuration_id: string;

  @Matches(PERIOD, { message: 'El periodo debe tener el formato AAAA-MM' })
  period: string;
}

export class LedgerAgentConfirmDto extends AgentConfirmDto {
  @IsUUID()
  fiscal_configuration_id: string;
}

export class BankPeriodDto extends PeriodDto {}

export class BankLedgerAccountDto extends FiscalQueryDto {
  /** Vacía = la cuenta de bancos de la configuración. */
  @IsOptional()
  @IsUUID()
  account_id?: string | null;
}

export class BankOptionsDto extends FiscalQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;
}

export class BankLinkDto extends FiscalQueryDto {
  /** Vacía = quitar la póliza del movimiento. */
  @IsOptional()
  @IsUUID()
  entry_id?: string | null;
}

export class BankEntriesDto extends FiscalQueryDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200, { message: 'Elige hasta 200 movimientos a la vez' })
  @IsUUID(undefined, { each: true })
  ids: string[];

  @IsUUID()
  account_id: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  concept?: string;
}

export class PayablesExportDto extends FiscalQueryDto {
  /** Proveedor; vacío = todos. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  vendor?: string;
}

export class RefundZipDto extends PeriodDto {
  /** Pólizas elegidas; vacío = todo el mes. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(400)
  @IsUUID(undefined, { each: true })
  ids?: string[];
}
