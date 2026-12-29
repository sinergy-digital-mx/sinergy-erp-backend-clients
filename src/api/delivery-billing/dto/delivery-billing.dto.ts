import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsISO8601, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { SHIPPING_DOCUMENT_STATUSES } from '../../../entities/logistics/shipping-document.entity';
import type { ShippingDocumentStatus } from '../../../entities/logistics/shipping-document.entity';
import { ORDER_DOCUMENT_KINDS } from '../../../entities/sales-orders/order-document.entity';
import type { OrderDocumentKind } from '../../../entities/sales-orders/order-document.entity';
import type { BillingDocument } from '../utils/order-documents.util';

export const BILLING_PAYMENTS = ['cash', 'transfer', 'pending', 'credit'] as const;
export type BillingPayment = (typeof BILLING_PAYMENTS)[number];

export class QueryDeliveryBillingDto {
  @IsISO8601({ strict: true })
  from: string;

  @IsISO8601({ strict: true })
  to: string;

  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;
}

export class CreateOrderDocumentDto {
  @IsIn(['invoice', 'remission', 'notice'])
  document: BillingDocument;

  /** cash: el chofer cobra · transfer · pending: de contado, sin definir · credit. */
  @IsIn([...BILLING_PAYMENTS])
  payment: BillingPayment;

  @IsOptional()
  @Matches(/^[A-Z]{1,2}\d{2}$/)
  uso_cfdi?: string;

  /** Factura a público en general o a nombre del cliente. Sin indicar, según su clasificación. */
  @IsOptional()
  @IsBoolean()
  as_public?: boolean;

  /** Régimen del cliente si no lo tiene guardado; se guarda en su ficha al facturar. */
  @IsOptional()
  @Matches(/^\d{3}$/)
  regimen_fiscal?: string;
}

export class UpdateDocumentSeriesDto {
  @IsIn([...ORDER_DOCUMENT_KINDS])
  kind: OrderDocumentKind;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(99_999_999)
  next_number: number;

  /** Con folios por razón social: de cuál son. */
  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;
}

export class QueryDriverReturnsDto {
  /** pending = por recibir · closed = Caja ya cerró · all. */
  @IsOptional()
  @IsIn(['pending', 'closed', 'all'])
  status?: 'pending' | 'closed' | 'all';

  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  date_from?: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  date_to?: string;
}

export class CheckShippingDocumentDto {
  @IsIn([...SHIPPING_DOCUMENT_STATUSES])
  status: ShippingDocumentStatus;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  amount_received?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;
}

export class CloseDriverReturnDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
