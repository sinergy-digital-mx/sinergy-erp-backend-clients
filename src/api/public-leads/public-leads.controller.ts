import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PublicLeadsService } from './public-leads.service';
import { SubmitPublicLeadDto } from './dto/submit-public-lead.dto';

/**
 * Formulario de contacto de sitios públicos (sin sesión).
 * La seguridad no depende de un secreto en el navegador: ver docs/API_PUBLIC_LEADS.md.
 */
@ApiTags('Public Leads')
@Controller('public/leads')
export class PublicLeadsController {
  constructor(private readonly publicLeadsService: PublicLeadsService) {}

  @Post()
  @HttpCode(202)
  @ApiOperation({ summary: 'Recibe el formulario de contacto de un sitio público y crea el lead en su empresa' })
  @ApiResponse({ status: 202, description: 'Recibido' })
  @ApiResponse({ status: 403, description: 'Origen no permitido o captcha inválido' })
  @ApiResponse({ status: 429, description: 'Demasiados envíos' })
  submit(@Body() dto: SubmitPublicLeadDto, @Req() req: any) {
    const forwarded = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim();
    const ip = forwarded || req.ip || req.socket?.remoteAddress || 'unknown';
    return this.publicLeadsService.submit(dto, { ip, origin: req.headers?.origin });
  }
}
