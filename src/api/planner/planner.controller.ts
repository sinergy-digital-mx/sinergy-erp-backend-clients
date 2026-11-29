import { Body, Controller, Get, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TenantModuleValidationGuard } from '../auth/tenant-module-validation.guard';
import { RequireAnyPermissions, RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { PlannerWeekQueryDto } from './dto/planner-week-query.dto';
import { UpdatePlannerPlacementsDto } from './dto/update-planner-placements.dto';
import { PlannerService } from './planner.service';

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
    return this.planner.getWeek(req.user.tenant_id, query.from);
  }

  @Patch('placements')
  @RequirePermissions({ entityType: 'Planner', action: 'Update' })
  @ApiOperation({ summary: 'Acomodar órdenes en un día o devolverlas a la bandeja' })
  save(
    @Body() dto: UpdatePlannerPlacementsDto,
    @Req() req: { user: { tenant_id: string } },
  ) {
    return this.planner.savePlacements(req.user.tenant_id, dto);
  }
}
