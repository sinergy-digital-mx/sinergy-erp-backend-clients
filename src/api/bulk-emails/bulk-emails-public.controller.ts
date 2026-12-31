import { Body, Controller, Get, Header, Headers, HttpCode, Param, ParseUUIDPipe, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { BulkEmailEventsService } from './services/bulk-email-events.service';
import { BulkEmailSettingsService } from './services/bulk-email-settings.service';
import { unsubscribePage } from './utils/unsubscribe-page.util';
import { isValidSignature } from './utils/webhook-signature.util';

/** Sin sesión: ligas de baja, imágenes de los correos y avisos firmados de Resend. */
@ApiExcludeController()
@Controller('public/bulk-emails')
export class BulkEmailsPublicController {
  constructor(
    private readonly events: BulkEmailEventsService,
    private readonly settings: BulkEmailSettingsService,
  ) {}

  @Get('baja/:id')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async unsubscribePage(@Param('id') id: string): Promise<string> {
    if (id === 'prueba') return unsubscribePage({ state: 'test' });
    const info = await this.events.unsubscribeInfo(id);
    return info ? unsubscribePage({ state: info.suppressed ? 'done' : 'ask', ...info }) : unsubscribePage({ state: 'missing' });
  }

  /** Botón de la página, o «Cancelar suscripción» de Gmail y Outlook (RFC 8058). */
  @Post('baja/:id')
  @HttpCode(200)
  @Header('Content-Type', 'text/html; charset=utf-8')
  async unsubscribe(@Param('id') id: string, @Body() body?: { action?: string }): Promise<string> {
    if (id === 'prueba') return unsubscribePage({ state: 'test' });
    const back = body?.action === 'back';
    await (back ? this.events.resubscribe(id) : this.events.unsubscribe(id));
    const info = await this.events.unsubscribeInfo(id);
    return info ? unsubscribePage({ state: info.suppressed ? 'done' : 'back', ...info }) : unsubscribePage({ state: 'missing' });
  }

  @Get('images/:id')
  async image(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response): Promise<void> {
    const { buffer, type } = await this.settings.readImage(id);
    res.set({
      'Content-Type': type,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
    res.end(buffer);
  }

  @Post('events/:organizationId')
  @HttpCode(200)
  async event(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Req() req: RawBodyRequest<Request>,
    @Headers('svix-id') id?: string,
    @Headers('svix-timestamp') timestamp?: string,
    @Headers('svix-signature') signature?: string,
  ): Promise<{ ok: true }> {
    const secret = await this.settings.trackingSecret(organizationId);
    const raw = req.rawBody?.toString('utf8') ?? '';
    if (!secret || !isValidSignature(secret, { id, timestamp, signature }, raw)) throw new UnauthorizedException();
    await this.events.handle(organizationId, JSON.parse(raw));
    return { ok: true };
  }
}
