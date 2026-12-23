import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { DriverPortalService } from './driver-portal.service';
import { DRIVER_PORTAL_ENTITY_CODE } from './driver-portal.constants';

@ApiTags('Driver Portal')
@ApiBearerAuth()
@Controller('tenant/driver-portal')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class DriverPortalController {
  constructor(private readonly service: DriverPortalService) {}

  @Get('shipments')
  @RequirePermissions({ entityType: DRIVER_PORTAL_ENTITY_CODE, action: 'Read' })
  @ApiOperation({ summary: 'Mis viajes activos, o los de un día (?date=YYYY-MM-DD, también cerrados)' })
  listMine(@Req() req: any, @Query('date') date?: string) {
    return this.service.listMyShipments(req.user.tenant_id, req.user.id, date);
  }

  @Get('shipments/:id')
  @RequirePermissions({ entityType: DRIVER_PORTAL_ENTITY_CODE, action: 'Read' })
  @ApiOperation({ summary: 'Mi envío: paradas, órdenes, líneas y estado del reporte' })
  getMine(@Param('id') id: string, @Req() req: any) {
    return this.service.getMyShipment(id, req.user.tenant_id, req.user.id);
  }

  @Get('notices')
  @RequirePermissions({ entityType: DRIVER_PORTAL_ENTITY_CODE, action: 'Read' })
  @ApiOperation({ summary: 'Avisos sin leer: órdenes o viajes que cambió Logística' })
  notices(@Req() req: any) {
    return this.service.listNotices(req.user.tenant_id, req.user.id);
  }

  @Post('notices/:noticeId/ack')
  @RequirePermissions({ entityType: DRIVER_PORTAL_ENTITY_CODE, action: 'Read' })
  @ApiOperation({ summary: 'Marcar un aviso como enterado' })
  acknowledge(@Param('noticeId') noticeId: string, @Req() req: any) {
    return this.service.acknowledgeNotice(req.user.tenant_id, req.user.id, noticeId);
  }

  @Post('shipments/:id/stops/:stopId/start')
  @RequirePermissions({ entityType: DRIVER_PORTAL_ENTITY_CODE, action: 'Update' })
  @ApiOperation({ summary: 'Iniciar la entrega de una orden (la primera pone el viaje En Ruta)' })
  start(@Param('id') id: string, @Param('stopId') stopId: string, @Req() req: any) {
    return this.service.startStop(id, stopId, req.user.tenant_id, req.user.id);
  }

  @Post('shipments/:id/stops/:stopId/cancel-start')
  @RequirePermissions({ entityType: DRIVER_PORTAL_ENTITY_CODE, action: 'Update' })
  @ApiOperation({ summary: 'Dejar para después una entrega iniciada y no reportada' })
  cancelStart(@Param('id') id: string, @Param('stopId') stopId: string, @Req() req: any) {
    return this.service.cancelStart(id, stopId, req.user.tenant_id, req.user.id);
  }

  @Post('shipments/:id/stops/:stopId/report')
  @RequirePermissions({ entityType: DRIVER_PORTAL_ENTITY_CODE, action: 'Update' })
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'photo', maxCount: 1 },
      { name: 'signature', maxCount: 1 },
    ]),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      'Pre-reporte de entrega (entregada / parcial / no entregada) con foto y/o firma. Campo `payload` = JSON.',
  })
  report(
    @Param('id') id: string,
    @Param('stopId') stopId: string,
    @Body('payload') payload: string,
    @UploadedFiles()
    files: { photo?: Express.Multer.File[]; signature?: Express.Multer.File[] },
    @Req() req: any,
  ) {
    return this.service.reportStop(id, stopId, req.user.tenant_id, req.user.id, payload, {
      photo: files?.photo?.[0],
      signature: files?.signature?.[0],
    });
  }
}
