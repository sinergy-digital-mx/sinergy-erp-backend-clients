import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TenantModuleValidationGuard } from '../auth/tenant-module-validation.guard';
import { RequireAnyPermissions, RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { PlannerWeekQueryDto } from './dto/planner-week-query.dto';
import { UpdatePlannerPlacementsDto } from './dto/update-planner-placements.dto';
import { PlannerService } from './planner.service';
import { CreatePlannerShipmentDto, UpdatePlannerShipmentDto } from './dto/planner-shipment.dto';

@ApiTags('Planificador')
@Controller('tenant/planner')
@UseGuards(JwtAuthGuard, TenantModuleValidationGuard, PermissionGuard)
@ApiBearerAuth()
export class PlannerController {
  constructor(private readonly planner: PlannerService) {}

  @Get('week')
  @RequireAnyPermissions(
    { entityType: 'Planner', action: 'Read' },
    { entityType: 'Planner', action: 'ViewMenu' },
  )
  @ApiOperation({ summary: 'Semana del planificador: bandeja y días' })
  week(@Query() query: PlannerWeekQueryDto, @Req() req: { user: { tenant_id: string } }) {
    return this.planner.getWeek(req.user.tenant_id, query.from, query.billing_branch_id);
  }

  @Patch('placements')
  @RequirePermissions({ entityType: 'Planner', action: 'Update' })
  @ApiOperation({ summary: 'Acomodar órdenes en un día o devolverlas a la bandeja' })
  save(
    @Body() dto: UpdatePlannerPlacementsDto,
    @Req() req: { user: { tenant_id: string; id: string } },
  ) {
    return this.planner.savePlacements(req.user.tenant_id, dto, req.user.id);
  }

  @Post('shipments')
  @RequirePermissions({ entityType: 'Planner', action: 'Update' })
  @ApiOperation({ summary: 'Crear envío planeado en un día' })
  createShipment(
    @Body() dto: CreatePlannerShipmentDto,
    @Req() req: { user: { tenant_id: string; id: string } },
  ) {
    return this.planner.createShipment(req.user.tenant_id, req.user.id, dto);
  }

  @Patch('shipments/:id')
  @RequirePermissions({ entityType: 'Planner', action: 'Update' })
  @ApiOperation({ summary: 'Editar envío planeado (día, nombre, unidad, chofer)' })
  updateShipment(
    @Param('id') id: string,
    @Body() dto: UpdatePlannerShipmentDto,
    @Req() req: { user: { tenant_id: string; id: string } },
  ) {
    return this.planner.updateShipment(req.user.tenant_id, id, dto, req.user.id);
  }

  @Delete('shipments/:id')
  @RequirePermissions({ entityType: 'Planner', action: 'Update' })
  @ApiOperation({ summary: 'Borrar envío planeado (las órdenes quedan en el día)' })
  deleteShipment(@Param('id') id: string, @Req() req: { user: { tenant_id: string; id: string } }) {
    return this.planner.deleteShipment(req.user.tenant_id, id, req.user.id);
  }
}
