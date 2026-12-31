import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, Req, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequireAnyPermissions, RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import {
  AddSuppressionDto, AudienceDto, DesignTurnDto, LaunchDto, PageQueryDto, PreviewDto, SaveCampaignDto, SaveSettingsDto, TestEmailDto, TrackingDto,
} from './dto/bulk-emails.dto';
import { BulkEmailAudienceService } from './services/bulk-email-audience.service';
import { BulkEmailCampaignsService } from './services/bulk-email-campaigns.service';
import { BulkEmailEventsService } from './services/bulk-email-events.service';
import { BulkEmailSettingsService } from './services/bulk-email-settings.service';
import { DesignAgentService } from './services/design-agent.service';

const permission = (action: 'Read' | 'Create' | 'Send' | 'Configure') => ({ entityType: 'bulk_emails', action });
const Can = (action: Parameters<typeof permission>[0]) => RequirePermissions(permission(action));

@ApiTags('Bulk emails')
@ApiBearerAuth()
@Controller('tenant/bulk-emails')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class BulkEmailsController {
  constructor(
    private readonly campaigns: BulkEmailCampaignsService,
    private readonly audience: BulkEmailAudienceService,
    private readonly events: BulkEmailEventsService,
    private readonly settings: BulkEmailSettingsService,
    private readonly designer: DesignAgentService,
  ) {}

  @Get('settings')
  @Can('Read')
  @ApiOperation({ summary: 'Datos de la empresa, remitente, tope diario y seguimiento' })
  getSettings(@Req() req: any) {
    return this.settings.view(req.user.tenant_id);
  }

  @Put('settings')
  @Can('Configure')
  @ApiOperation({ summary: 'Guardar datos de la empresa y tope diario' })
  saveSettings(@Body() dto: SaveSettingsDto, @Req() req: any) {
    return this.settings.save(req.user.tenant_id, dto);
  }

  @Post('settings/tracking')
  @Can('Configure')
  @ApiOperation({ summary: 'Activar el seguimiento de entregas en Resend, o con una clave capturada a mano' })
  enableTracking(@Body() dto: TrackingDto, @Req() req: any) {
    return this.settings.enableTracking(req.user.tenant_id, dto.secret);
  }

  @Delete('settings/tracking')
  @Can('Configure')
  @ApiOperation({ summary: 'Desactivar el seguimiento de entregas' })
  disableTracking(@Req() req: any) {
    return this.settings.disableTracking(req.user.tenant_id);
  }

  @Post('images')
  @RequireAnyPermissions(permission('Create'), permission('Configure'))
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Subir una imagen JPG, PNG o GIF de hasta 2 MB' })
  uploadImage(@UploadedFile() file: { buffer: Buffer } | undefined, @Req() req: any) {
    return this.settings.uploadImage(req.user.tenant_id, file);
  }

  @Get('audience')
  @Can('Read')
  @ApiOperation({ summary: 'Grupos de clientes y prospectos que se pueden elegir' })
  audienceOptions(@Req() req: any) {
    return this.audience.options(req.user.tenant_id);
  }

  @Post('audience/count')
  @HttpCode(200)
  @Can('Read')
  @ApiOperation({ summary: 'Cuántos lo recibirían y cuántos quedan fuera' })
  countAudience(@Body() dto: AudienceDto, @Req() req: any) {
    return this.campaigns.countAudience(req.user.tenant_id, dto);
  }

  @Post('preview')
  @HttpCode(200)
  @Can('Read')
  @ApiOperation({ summary: 'Correo armado con datos de ejemplo' })
  preview(@Body() dto: PreviewDto, @Req() req: any) {
    return this.campaigns.preview(req.user.tenant_id, dto);
  }

  @Post('design/turn')
  @HttpCode(200)
  @Can('Create')
  @ApiOperation({ summary: 'Pedirle a la IA el diseño del correo o un cambio. No guarda nada' })
  designTurn(@Body() dto: DesignTurnDto, @Req() req: any) {
    return this.designer.turn(req.user.tenant_id, dto);
  }

  @Get('suppressions')
  @Can('Read')
  @ApiOperation({ summary: 'Correos que ya no reciben campañas' })
  suppressions(@Query() query: PageQueryDto, @Req() req: any) {
    return this.events.listSuppressions(req.user.tenant_id, query);
  }

  @Post('suppressions')
  @Can('Send')
  @ApiOperation({ summary: 'Agregar correos a la lista de bajas' })
  addSuppressions(@Body() dto: AddSuppressionDto, @Req() req: any) {
    return this.events.addSuppressions(req.user.tenant_id, dto.emails);
  }

  @Delete('suppressions/:id')
  @HttpCode(204)
  @Can('Send')
  @ApiOperation({ summary: 'Quitar una baja capturada a mano o por rebote' })
  removeSuppression(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.events.removeSuppression(req.user.tenant_id, id);
  }

  @Get('campaigns')
  @Can('Read')
  @ApiOperation({ summary: 'Campañas con sus resultados' })
  list(@Query() query: PageQueryDto, @Req() req: any) {
    return this.campaigns.list(req.user.tenant_id, query);
  }

  @Post('campaigns')
  @Can('Create')
  @ApiOperation({ summary: 'Crear un borrador' })
  create(@Body() dto: SaveCampaignDto, @Req() req: any) {
    return this.campaigns.save(req.user.tenant_id, req.user.id, dto);
  }

  @Get('campaigns/:id')
  @Can('Read')
  detail(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.campaigns.detail(req.user.tenant_id, id);
  }

  @Put('campaigns/:id')
  @Can('Create')
  @ApiOperation({ summary: 'Guardar un borrador' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveCampaignDto, @Req() req: any) {
    return this.campaigns.save(req.user.tenant_id, req.user.id, dto, id);
  }

  @Delete('campaigns/:id')
  @HttpCode(204)
  @Can('Create')
  @ApiOperation({ summary: 'Eliminar un borrador' })
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.campaigns.remove(req.user.tenant_id, id);
  }

  @Get('campaigns/:id/recipients')
  @Can('Read')
  @ApiOperation({ summary: 'Destinatarios y qué pasó con cada uno' })
  recipients(@Param('id', ParseUUIDPipe) id: string, @Query() query: PageQueryDto, @Req() req: any) {
    return this.campaigns.recipients(req.user.tenant_id, id, query);
  }

  @Post('campaigns/:id/duplicate')
  @Can('Create')
  duplicate(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.campaigns.duplicate(req.user.tenant_id, req.user.id, id);
  }

  @Post('campaigns/:id/test')
  @HttpCode(200)
  @Can('Send')
  @ApiOperation({ summary: 'Mandar una prueba a un solo correo' })
  test(@Param('id', ParseUUIDPipe) id: string, @Body() dto: TestEmailDto, @Req() req: any) {
    return this.campaigns.sendTest(req.user.tenant_id, id, dto.email);
  }

  @Post('campaigns/:id/launch')
  @HttpCode(200)
  @Can('Send')
  @ApiOperation({ summary: 'Enviar ahora o programar' })
  launch(@Param('id', ParseUUIDPipe) id: string, @Body() dto: LaunchDto, @Req() req: any) {
    return this.campaigns.launch(req.user.tenant_id, req.user.id, id, dto);
  }

  @Post('campaigns/:id/pause')
  @HttpCode(200)
  @Can('Send')
  pause(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.campaigns.pause(req.user.tenant_id, id);
  }

  @Post('campaigns/:id/resume')
  @HttpCode(200)
  @Can('Send')
  resume(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.campaigns.resume(req.user.tenant_id, id);
  }

  @Post('campaigns/:id/cancel')
  @HttpCode(200)
  @Can('Send')
  @ApiOperation({ summary: 'Programada vuelve a borrador; en curso deja de enviar' })
  cancel(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.campaigns.cancel(req.user.tenant_id, id);
  }
}
