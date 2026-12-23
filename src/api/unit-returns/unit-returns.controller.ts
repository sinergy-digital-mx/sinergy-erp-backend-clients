import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { UnitReturnsService } from './unit-returns.service';
import {
  ApproveStopDto,
  CloseUnitReturnDto,
  QueryUnitReturnsDto,
  QueryUnitReturnStatsDto,
} from './dto/unit-return.dto';

/** Entidad RBAC: UnitReturn (ViewMenu, Read, Update). */
const ENTITY = 'UnitReturn';

@ApiTags('Unit Returns')
@ApiBearerAuth()
@Controller('tenant/unit-returns')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class UnitReturnsController {
  constructor(private readonly service: UnitReturnsService) {}

  @Get()
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Envíos por revisar (en ruta) o ya cerrados' })
  list(@Query() query: QueryUnitReturnsDto, @Req() req: any) {
    return this.service.list(req.user.tenant_id, query);
  }

  @Get('stats')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Resumen: en ruta, entregas por aprobar, listos para cerrar' })
  stats(@Query() query: QueryUnitReturnStatsDto, @Req() req: any) {
    return this.service.stats(req.user.tenant_id, query);
  }

  @Get(':id')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Envío con reportes del chofer, evidencia y líneas' })
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.service.findOne(id, req.user.tenant_id);
  }

  @Post(':id/start')
  @RequirePermissions({ entityType: ENTITY, action: 'Update' })
  @ApiOperation({ summary: 'Iniciar el retorno: la unidad llegó y se empieza a recibir' })
  start(@Param('id') id: string, @Req() req: any) {
    return this.service.start(id, req.user.tenant_id, req.user.id);
  }

  @Post(':id/stops/:stopId/approve')
  @RequirePermissions({ entityType: ENTITY, action: 'Update' })
  @ApiOperation({ summary: 'Aprobar el resultado de una orden (completa / parcial / no entregada)' })
  approve(
    @Param('id') id: string,
    @Param('stopId') stopId: string,
    @Body() dto: ApproveStopDto,
    @Req() req: any,
  ) {
    return this.service.approveStop(id, stopId, req.user.tenant_id, req.user.id, dto);
  }

  @Post(':id/stops/:stopId/reopen')
  @RequirePermissions({ entityType: ENTITY, action: 'Update' })
  @ApiOperation({ summary: 'Quitar la aprobación de una orden (envío abierto)' })
  reopen(@Param('id') id: string, @Param('stopId') stopId: string, @Req() req: any) {
    return this.service.reopenStop(id, stopId, req.user.tenant_id);
  }

  @Post(':id/close')
  @RequirePermissions({ entityType: ENTITY, action: 'Update' })
  @ApiOperation({
    summary: 'Cerrar el envío: devoluciones a inventario / merma, estatus final de OV y unidad libre',
  })
  close(@Param('id') id: string, @Body() dto: CloseUnitReturnDto, @Req() req: any) {
    return this.service.close(id, req.user.tenant_id, req.user.id, dto);
  }
}
