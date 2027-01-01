import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsString, IsUUID, MaxLength, ValidateNested } from 'class-validator';

/** Un mensaje del chat «Crear orden de compra con IA» (multipart: texto + `files`). Los objetos llegan como JSON en texto. */
export class PurchaseOrderAssistantTurnDto {
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;

  /** JSON: [{ role: 'user'|'assistant', text }] */
  @IsOptional()
  @IsString()
  @MaxLength(60000)
  history?: string;

  /** JSON: el borrador como está en pantalla (ver PurchaseDraft). */
  @IsOptional()
  @IsString()
  @MaxLength(200000)
  draft?: string;

  @IsOptional()
  @IsString()
  @MaxLength(36)
  vendor_id?: string;

  /** Sucursal del borrador (para contar el stock en sus almacenes). */
  @IsOptional()
  @IsString()
  @MaxLength(36)
  billing_branch_id?: string;
}

export class PurchaseOrderAssistantReviewDto {
  @IsOptional()
  @IsUUID()
  vendor_id?: string;

  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID(undefined, { each: true })
  product_ids: string[];

  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  invoice_numbers: string[];
}

export class PurchaseAssistantLearnItemDto {
  @IsString()
  @MaxLength(255)
  ref: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  code?: string;

  @IsUUID()
  product_id: string;
}

export class PurchaseOrderAssistantLearnDto {
  @IsUUID()
  vendor_id: string;

  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => PurchaseAssistantLearnItemDto)
  items: PurchaseAssistantLearnItemDto[];
}
