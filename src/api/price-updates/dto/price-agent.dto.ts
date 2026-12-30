import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { VersionPriceDto } from './price-list-version.dto';
import { TIME_PATTERN } from '../utils/effective-date.util';
import { SavePurchaseCostDto } from './purchase-cost.dto';

/** Lo que llega al confirmar las tarjetas del agente de precios. */
export class AgentPriceDto extends VersionPriceDto {
  @IsUUID()
  product_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.0001, { message: 'El precio debe ser mayor a cero' })
  @Max(99999999)
  declare price: number;
}

export class AgentPricesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(400)
  @ValidateNested({ each: true })
  @Type(() => AgentPriceDto)
  prices: AgentPriceDto[];
}

export class AgentVersionDto {
  @IsUUID()
  version_id: string;
}

export class AgentPullCostsDto extends AgentVersionDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(60)
  @IsUUID('all', { each: true })
  product_ids: string[];
}

export class AgentPurchaseCostDto extends SavePurchaseCostDto {
  @IsUUID()
  product_id: string;
}

export class AgentPublishDto extends AgentVersionDto {
  @IsDateString()
  valid_from: string;

  @IsOptional()
  @Matches(TIME_PATTERN)
  valid_from_time?: string | null;

  @IsOptional()
  @IsDateString()
  valid_to?: string | null;

  /** Huella de los precios que mostró la tarjeta: si cambió, hay que revisar otra vez. */
  @IsString()
  @MaxLength(40)
  signature: string;
}
