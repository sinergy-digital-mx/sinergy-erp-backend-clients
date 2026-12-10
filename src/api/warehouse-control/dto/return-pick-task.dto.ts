import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';

/** Problema que encontró el verificador en un producto de la tarima. */
export const VERIFY_ISSUES = ['missing', 'excess', 'qty'] as const;
export type VerifyIssue = (typeof VERIFY_ISSUES)[number];

export class ReturnPickLineDto {
  @IsUUID()
  id: string;

  @IsIn(VERIFY_ISSUES as unknown as string[])
  issue: VerifyIssue;
}

/** Verificación: regresar la tarea de un almacén (frío/seco) para que corrija. */
export class ReturnPickTaskDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReturnPickLineDto)
  lines: ReturnPickLineDto[];
}
