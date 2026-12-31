import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

/**
 * Un mensaje del chat "Crear orden con IA" (multipart: texto + imágenes `files`).
 * `history` y `lines` llegan como JSON en texto por ser multipart.
 */
export class SalesOrderAssistantTurnDto {
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;

  /** JSON: [{ role: 'user'|'assistant', text }] */
  @IsOptional()
  @IsString()
  @MaxLength(60000)
  history?: string;

  /** JSON: [{ ref, quantity, unit, note, product_id? }] (pedido actual con lo ya elegido) */
  @IsOptional()
  @IsString()
  @MaxLength(120000)
  lines?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  customer_id?: string;

  /** Sucursal del borrador (para contar el stock en sus almacenes). */
  @IsOptional()
  @IsString()
  @MaxLength(36)
  billing_branch_id?: string;

  /** Notas generales del borrador. */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class SalesOrderAssistantUnitsDto {
  @IsString()
  @MaxLength(64)
  customer_id: string;

  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @MaxLength(36, { each: true })
  product_ids: string[];
}

export class AssistantLearnItemDto {
  @IsString()
  @MaxLength(255)
  ref: string;

  @IsString()
  @MaxLength(36)
  product_id: string;
}

export class SalesOrderAssistantLearnDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  customer_id?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AssistantLearnItemDto)
  items: AssistantLearnItemDto[];
}
