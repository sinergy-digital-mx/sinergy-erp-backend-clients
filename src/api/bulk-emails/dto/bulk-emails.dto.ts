import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, Equals, IsArray, IsBoolean, IsIn, IsInt, IsISO8601, IsNotEmpty, IsObject, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import type { CampaignDesign } from '../../../entities/bulk-emails/campaign-design.types';
import type { AudienceScope } from '../../../entities/bulk-emails/email-campaign.entity';

const SCOPES = ['none', 'all', 'groups'];
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ExtraRecipientDto {
  @IsString()
  @MaxLength(255)
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;
}

export class AudienceDto {
  @IsIn(SCOPES)
  customers: AudienceScope;

  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  customer_groups: string[];

  @IsIn(SCOPES)
  leads: AudienceScope;

  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  lead_groups: string[];

  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => ExtraRecipientDto)
  extra: ExtraRecipientDto[];
}

export class ContentDto {
  @IsIn(['design', 'simple', 'html'])
  mode: 'design' | 'simple' | 'html';

  /** Correo por bloques. Se limpia con `normalizeDesign` antes de usarse. */
  @IsOptional()
  @IsObject()
  design?: CampaignDesign | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20_000)
  body?: string;

  @IsOptional()
  @IsUUID()
  image_id?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  button_text?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  button_url?: string;

  /** Gmail corta los correos de más de 102 KB y la API recibe hasta 100 KB por guardado. */
  @IsOptional()
  @IsString()
  @MaxLength(60_000)
  html?: string;
}

export class SaveCampaignDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Ponle un nombre a la campaña' })
  @MaxLength(150)
  name: string;

  @Transform(trim)
  @IsString()
  @MaxLength(200)
  subject: string;

  @Transform(trim)
  @IsString()
  @MaxLength(200)
  preheader: string;

  @ValidateNested()
  @Type(() => ContentDto)
  content: ContentDto;

  @ValidateNested()
  @Type(() => AudienceDto)
  audience: AudienceDto;
}

export class PreviewDto {
  @IsString()
  @MaxLength(200)
  subject: string;

  @IsString()
  @MaxLength(200)
  preheader: string;

  @ValidateNested()
  @Type(() => ContentDto)
  content: ContentDto;
}

export class DesignHistoryDto {
  @IsIn(['user', 'assistant'])
  role: 'user' | 'assistant';

  @IsString()
  @MaxLength(4000)
  text: string;
}

export class DesignTurnDto {
  @IsString()
  @MaxLength(4000)
  message: string;

  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => DesignHistoryDto)
  history: DesignHistoryDto[];

  @IsString()
  @MaxLength(150)
  name: string;

  @IsString()
  @MaxLength(200)
  subject: string;

  @IsString()
  @MaxLength(200)
  preheader: string;

  @IsOptional()
  @IsObject()
  design?: CampaignDesign | null;

  /** Fotos que la persona ya subió en esta campaña. */
  @IsArray()
  @ArrayMaxSize(40)
  @IsUUID(undefined, { each: true })
  images: string[];

  /** Las que acompañan este mensaje: la IA las ve. */
  @IsArray()
  @ArrayMaxSize(4)
  @IsUUID(undefined, { each: true })
  attached: string[];
}

export class TestEmailDto {
  @Transform(trim)
  @IsString()
  @MaxLength(255)
  email: string;
}

export class LaunchDto {
  /** Cuántos vio el usuario al confirmar: si la lista cambió, se vuelve a preguntar. */
  @IsInt()
  @Min(1)
  expected: number;

  @IsBoolean()
  @Equals(true, { message: 'Confirma que estas personas aceptaron recibir correos' })
  consent: boolean;

  /** Vacío = enviar ahora. */
  @IsOptional()
  @IsISO8601()
  scheduled_at?: string | null;
}

export class PageQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  status?: string;
}

export class AddSuppressionDto {
  @IsArray()
  @ArrayMaxSize(1000)
  @IsString({ each: true })
  @MaxLength(255, { each: true })
  emails: string[];
}

export class SaveSettingsDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Escribe el nombre de la empresa' })
  @MaxLength(160)
  company_name: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Escribe la dirección de la empresa' })
  @MaxLength(300)
  address: string;

  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Color inválido' })
  color: string;

  @IsOptional()
  @IsUUID()
  logo_id?: string | null;

  @IsInt()
  @Min(1)
  @Max(50_000)
  daily_limit: number;
}

export class TrackingDto {
  /** Clave de firma de Resend, si el aviso se dio de alta a mano. */
  @IsOptional()
  @Matches(/^whsec_[A-Za-z0-9+/=]+$/, { message: 'La clave empieza con whsec_' })
  @MaxLength(200)
  secret?: string;
}
