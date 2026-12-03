import { Controller, Get, Header, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { QzService } from './qz.service';

/** Certificado y firma para QZ Tray (impresión de tickets sin pedir permiso cada vez). */
@ApiTags('QZ Tray')
@ApiBearerAuth()
@Controller('tenant/qz')
@UseGuards(JwtAuthGuard)
export class QzController {
  constructor(private readonly qz: QzService) {}

  @Get('digital-certificate')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Certificado público de Pólux para QZ Tray' })
  getCertificate(): string {
    return this.qz.getCertificate();
  }

  @Get('sign')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Firma una solicitud de QZ Tray (RSA-SHA512, base64)' })
  @ApiQuery({ name: 'request', required: true })
  sign(@Query('request') request: string): string {
    return this.qz.sign(request);
  }
}
