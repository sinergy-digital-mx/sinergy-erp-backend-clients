import { BadRequestException, Injectable } from '@nestjs/common';
import {
  BANK_COVER_INSTRUCTIONS,
  BANK_COVER_SCHEMA,
  BankCoverRaw,
  BankCoverReading,
  normalizeBankCover,
} from '../utils/bank-cover.util';
import { AiClientService, AiContentBlock, AiImageMediaType } from './ai-client.service';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Proveedores: lee la carátula bancaria para no capturar la CLABE a mano. No guarda el archivo. */
@Injectable()
export class BankCoverReaderService {
  constructor(private readonly ai: AiClientService) {}

  async read(tenantId: string, file: Express.Multer.File | undefined): Promise<BankCoverReading> {
    if (!file?.buffer?.length) throw new BadRequestException('Sube la carátula del estado de cuenta');
    const isPdf = file.buffer.subarray(0, 5).toString('latin1') === '%PDF-';
    const type = String(file.mimetype || '').toLowerCase();
    if (!isPdf && !IMAGE_TYPES.includes(type)) throw new BadRequestException('La carátula debe ser PDF, JPG, PNG o WEBP');
    if (!isPdf && file.buffer.length > 5 * 1024 * 1024) throw new BadRequestException('La foto pesa más de 5 MB');
    const data = file.buffer.toString('base64');
    const document: AiContentBlock = isPdf ? { type: 'document', data } : { type: 'image', mediaType: type as AiImageMediaType, data };
    const raw = await this.ai.structured<BankCoverRaw>(tenantId, {
      content: [document, { type: 'text', text: BANK_COVER_INSTRUCTIONS }],
      schema: BANK_COVER_SCHEMA,
      refusalMessage: 'La IA no pudo leer este archivo. Llena los datos a mano.',
    });
    if (!raw.is_bank_document) throw new BadRequestException('Ese archivo no trae los datos de una cuenta de banco');
    return normalizeBankCover(raw);
  }
}
