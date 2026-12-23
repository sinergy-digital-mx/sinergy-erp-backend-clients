import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class CreateQuotationLineItemDto {
  @IsUUID()
  product_id: string;

  @IsUUID()
  product_uom_id: string;

  @IsNumber()
  @IsPositive()
  quantity: number;

  @ApiProperty({
    required: false,
    description: 'Medida vendida (producto por medida). quantity ya es piezas × medida en la unidad del producto.',
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  measure?: number;

  @ApiProperty({
    required: false,
    description: 'Lista de flete. En el producto: se le cobra flete. En el servicio FLETE: lista de la que salió el precio.',
  })
  @IsOptional()
  @IsUUID()
  freight_list_id?: string;

  @ApiProperty({
    description:
      'Precio unitario capturado en POS o en el alta manual. Hasta 4 decimales (p. ej. 2.150). Se persiste tal cual y se reusa al convertir a OV.',
  })
  @IsNumber()
  @Min(0)
  unit_price: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount_percentage?: number = 0;

  @ApiProperty({
    required: false,
    description:
      'Descuento de producto seleccionado en POS. Tiene prioridad sobre discount_percentage.',
  })
  @IsOptional()
  @IsUUID()
  product_discount_id?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  iva_percentage?: number = 0;

  @IsOptional()
  @IsNumber()
  @Min(0)
  ieps_percentage?: number = 0;

  @ApiProperty({
    required: false,
    description: 'Observación de la línea. Se imprime en el PDF y pasa a la OV al convertir.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class CreateQuotationDto {
  @IsUUID()
  fiscal_configuration_id: string;

  @ApiProperty({
    required: false,
    description:
      'Sucursal. Obligatoria en MANUAL. En POS, si se omite se toma del almacén.',
  })
  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;

  @ApiProperty({
    required: false,
    description:
      'Almacén. Obligatorio en POS. En MANUAL no se envía.',
  })
  @ValidateIf(
    (dto: CreateQuotationDto) =>
      dto.quotation_type === 'POS' || dto.warehouse_id != null,
  )
  @IsUUID()
  warehouse_id?: string;

  @ApiProperty({
    required: false,
    description:
      'Cliente. Obligatorio en MANUAL. En POS es opcional (mostrador si se omite).',
  })
  @IsOptional()
  @IsNumber()
  customer_id?: number;

  @IsDateString()
  expected_delivery_date: string;

  @IsOptional()
  @IsEnum(['POS', 'MANUAL'])
  quotation_type?: 'POS' | 'MANUAL';

  @ValidateIf((dto: CreateQuotationDto) => dto.quotation_type === 'POS')
  @IsUUID()
  @ApiProperty({
    required: false,
    description: 'Vendedor. Obligatorio en POS.',
  })
  seller_user_id?: string;

  @IsOptional()
  @IsUUID()
  assigned_seller_user_id?: string;

  @IsOptional()
  @IsString()
  fiscal_razon_social?: string;

  @ApiPropertyOptional({ description: 'Nombre de la persona para un anticipo a público en general' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  walk_in_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string;

  @IsOptional()
  @IsUUID()
  global_discount_id?: string;

  @ApiProperty({
    required: false,
    description:
      'Anticipo con IVA que caja debe cobrar. Parcial o total de la cotización. Exige datos fiscales del cliente.',
  })
  @IsOptional()
  @IsNumber()
  @Min(0.01)
  advance_amount?: number;

  @ApiProperty({
    required: false,
    description:
      'Uso CFDI del anticipo (catálogo SAT). Solo con advance_amount. Si se omite, caja timbra con G01.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(4)
  advance_uso_cfdi?: string;

  @ApiProperty({
    required: false,
    enum: ['PUE', 'PPD'],
    description:
      'Método de pago del CFDI de anticipo. Solo con advance_amount. Si se omite, PUE.',
  })
  @IsOptional()
  @IsIn(['PUE', 'PPD'])
  advance_metodo_pago?: 'PUE' | 'PPD';

  @ApiProperty({
    required: false,
    enum: ['unknown', 'products'],
    description:
      'unknown: el cliente no sabe qué va a llevar. products: la cotización guarda los productos y la factura de anticipo sigue siendo el concepto SAT.',
  })
  @IsOptional()
  @IsIn(['unknown', 'products'])
  advance_case?: 'unknown' | 'products';

  @ApiProperty({
    required: false,
    enum: ['demo', 'production'],
    description:
      'Ambiente Finkok del anticipo. Solo con advance_amount. Si se omite, caja usa el ambiente activo.',
  })
  @IsOptional()
  @IsIn(['demo', 'production'], { message: 'El ambiente del anticipo debe ser demo o producción' })
  advance_stamp_environment?: 'demo' | 'production';

  @ApiProperty({
    required: false,
    description: 'Forma de pago SAT del anticipo: 01 efectivo, 02 cheque, 03 transferencia, 04 tarjeta.',
  })
  @IsOptional()
  @IsIn(['01', '02', '03', '04', '28'])
  advance_forma_pago?: '01' | '02' | '03' | '04' | '28';

  @ApiProperty({
    required: false,
    description: 'IVA del anticipo cuando la cotización no trae productos (0, 8 o 16).',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsIn([0, 8, 16])
  advance_iva_percentage?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQuotationLineItemDto)
  line_items: CreateQuotationLineItemDto[];
}
