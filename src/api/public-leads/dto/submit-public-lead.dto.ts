import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Length, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class SubmitPublicLeadDto {
  @ApiProperty({ description: 'Clave pública del formulario', example: 'vexia-site' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  form_key: string;

  @ApiProperty({ description: 'Nombre completo', example: 'Ana Torres' })
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  name: string;

  @ApiProperty({ description: 'Correo', example: 'ana@empresa.mx' })
  @Transform(trim)
  @IsEmail()
  @MaxLength(160)
  email: string;

  @ApiProperty({ description: 'Teléfono (opcional)', required: false, example: '+52 664 123 4567' })
  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiProperty({ description: 'Empresa (opcional)', required: false, example: 'Maderería del Valle' })
  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(160)
  company?: string;

  @ApiProperty({ description: 'Qué necesita (opcional)', required: false, example: 'pollux' })
  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(60)
  interest?: string;

  @ApiProperty({ description: 'Mensaje', example: 'Queremos un punto de venta para 3 sucursales.' })
  @Transform(trim)
  @IsString()
  @Length(5, 3000)
  message: string;

  @ApiProperty({ description: 'Campo trampa: debe ir vacío', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  website?: string;

  @ApiProperty({ description: 'Milisegundos (epoch) en que se abrió el formulario', example: 1765000000000 })
  @IsInt()
  started_at: number;

  @ApiProperty({ description: 'Token de Cloudflare Turnstile (si el formulario lo usa)', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(4096)
  captcha_token?: string;

  @ApiProperty({ description: 'Página desde la que se envió', required: false, example: '/contacto/' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  page?: string;
}
