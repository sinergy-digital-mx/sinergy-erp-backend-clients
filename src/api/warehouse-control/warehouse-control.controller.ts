import {
  Body,
  Controller,
  ForbiddenException,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TenantModuleValidationGuard } from '../auth/tenant-module-validation.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { WarehouseControlService } from './warehouse-control.service';
import { PermissionService } from '../rbac/services/permission.service';
import {
  DispatchControlDeskJobDto,
  UpdateControlDeskSettingsDto,
  UpdateWarehouseStorageKindDto,
} from './dto/control-desk-process.dto';
import { QueryControlDeskBoardDto } from './dto/query-control-desk-board.dto';
import { AssignPositionDto } from './dto/assign-position.dto';
import { CompletePickTaskDto } from './dto/complete-pick-task.dto';
import { ReturnPickTaskDto } from './dto/return-pick-task.dto';
import { CorroborateSalesOrderDto } from './dto/corroborate-sales-order.dto';
import { CreateControlDeskPositionDto } from './dto/create-control-desk-position.dto';
import { UpdateControlDeskPositionDto } from './dto/update-control-desk-position.dto';
import { QueryControlDeskPositionsDto } from './dto/query-control-desk-positions.dto';

@ApiTags('Mesa de Control')
@Controller('tenant/warehouse-control')
@UseGuards(JwtAuthGuard, TenantModuleValidationGuard, PermissionGuard)
@ApiBearerAuth()
export class WarehouseControlController {
  constructor(
    private readonly service: WarehouseControlService,
    private readonly permissionService: PermissionService,
  ) {}

  @Get()
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Read' })
  @ApiOperation({ summary: 'Tablero Mesa de Control (KPIs, mapa, cola)' })
  getBoard(@Query() query: QueryControlDeskBoardDto, @Req() req: any) {
    return this.service.getBoard(req.user.tenant_id, this.actor(req), query);
  }

  @Get('stats')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Read' })
  @ApiOperation({ summary: 'Conteos de Mesa de Control' })
  getStats(@Query() query: QueryControlDeskBoardDto, @Req() req: any) {
    return this.service.getStats(req.user.tenant_id, this.actor(req), query);
  }

  @Get('positions')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Read' })
  @ApiOperation({ summary: 'Catálogo de posiciones de piso' })
  listPositions(@Query() query: QueryControlDeskPositionsDto, @Req() req: any) {
    return this.service.listPositions(req.user.tenant_id, query);
  }

  @Post('positions')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Create' })
  @ApiOperation({ summary: 'Crear posición de piso' })
  createPosition(@Body() dto: CreateControlDeskPositionDto, @Req() req: any) {
    return this.service.createPosition(req.user.tenant_id, dto);
  }

  @Put('positions/:positionId')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Create' })
  @ApiOperation({ summary: 'Editar posición de piso' })
  updatePosition(
    @Param('positionId') positionId: string,
    @Body() dto: UpdateControlDeskPositionDto,
    @Req() req: any,
  ) {
    return this.service.updatePosition(positionId, req.user.tenant_id, dto);
  }

  @Delete('positions/:positionId')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Create' })
  @ApiOperation({ summary: 'Eliminar posición de piso' })
  deletePosition(@Param('positionId') positionId: string, @Req() req: any) {
    return this.service.deletePosition(positionId, req.user.tenant_id);
  }

  @Get('settings')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Read' })
  @ApiOperation({ summary: 'Interruptores del proceso de Mesa de Control' })
  getSettings(@Req() req: any) {
    return this.service.getSettings(req.user.tenant_id);
  }

  @Put('settings')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Create' })
  @ApiOperation({ summary: 'Guardar interruptores del proceso de Mesa de Control' })
  updateSettings(@Body() dto: UpdateControlDeskSettingsDto, @Req() req: any) {
    return this.service.updateSettings(req.user.tenant_id, dto);
  }

  @Get('warehouses')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Read' })
  @ApiOperation({ summary: 'Almacenes con tipo frío/seco' })
  listWarehouses(@Query('billing_branch_id') billingBranchId: string, @Req() req: any) {
    return this.service.listWarehouses(req.user.tenant_id, billingBranchId || undefined);
  }

  @Put('warehouses/:warehouseId')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Create' })
  @ApiOperation({ summary: 'Marcar almacén como frío o seco' })
  updateWarehouseKind(
    @Param('warehouseId') warehouseId: string,
    @Body() dto: UpdateWarehouseStorageKindDto,
    @Req() req: any,
  ) {
    return this.service.updateWarehouseKind(req.user.tenant_id, warehouseId, dto);
  }

  @Get(':jobId')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Read' })
  @ApiOperation({ summary: 'Detalle de job / OV en Mesa de Control' })
  findOne(@Param('jobId') jobId: string, @Req() req: any) {
    return this.service.findOneJob(jobId, req.user.tenant_id, this.actor(req));
  }

  @Post(':jobId/clear-position')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Update' })
  @ApiOperation({ summary: 'Quitar la orden de la tarima y regresarla a Reservada' })
  clearPosition(@Param('jobId') jobId: string, @Req() req: any) {
    return this.service.clearPosition(jobId, req.user.tenant_id, this.actor(req));
  }

  @Post(':jobId/assign-position')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Update' })
  @ApiOperation({ summary: 'Asignar posición de piso (o la siguiente libre)' })
  assignPosition(
    @Param('jobId') jobId: string,
    @Body() dto: AssignPositionDto,
    @Req() req: any,
  ) {
    return this.service.assignPosition(
      jobId,
      dto,
      req.user.tenant_id,
      this.actor(req),
    );
  }

  @Post(':jobId/tasks/:taskId/start')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Update' })
  @ApiOperation({ summary: 'Iniciar picking de un almacén' })
  startTask(
    @Param('jobId') jobId: string,
    @Param('taskId') taskId: string,
    @Req() req: any,
  ) {
    return this.service.startTask(jobId, taskId, req.user.tenant_id, this.actor(req));
  }

  @Post(':jobId/tasks/:taskId/complete')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Update' })
  @ApiOperation({ summary: 'Cerrar picking de un almacén (FIFO de ese almacén)' })
  completeTask(
    @Param('jobId') jobId: string,
    @Param('taskId') taskId: string,
    @Body() dto: CompletePickTaskDto,
    @Req() req: any,
  ) {
    return this.service.completeTask(
      jobId,
      taskId,
      dto,
      req.user.tenant_id,
      this.actor(req),
    );
  }

  @Post(':jobId/tasks/:taskId/return')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Update' })
  @ApiOperation({ summary: 'Verificación: regresar la tarea a su almacén para corregir' })
  returnTask(
    @Param('jobId') jobId: string,
    @Param('taskId') taskId: string,
    @Body() dto: ReturnPickTaskDto,
    @Req() req: any,
  ) {
    return this.service.returnTask(jobId, taskId, dto, req.user.tenant_id, this.actor(req));
  }

  @Post(':jobId/assemble')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Update' })
  @ApiOperation({ summary: 'Marcar armando / armada' })
  assemble(@Param('jobId') jobId: string, @Req() req: any) {
    return this.service.assemble(jobId, req.user.tenant_id, this.actor(req));
  }

  @Post(':jobId/corroborate')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Update' })
  @ApiOperation({ summary: 'Corroborar armado → Lista para entrega' })
  corroborate(
    @Param('jobId') jobId: string,
    @Body() dto: CorroborateSalesOrderDto,
    @Req() req: any,
  ) {
    return this.service.corroborate(
      jobId,
      dto,
      req.user.tenant_id,
      this.actor(req),
    );
  }

  @Post(':jobId/dispatch')
  @RequirePermissions({ entityType: 'WarehouseControl', action: 'Update' })
  @ApiOperation({ summary: 'Pedido armado: subir a la unidad del envío o guardar en resguardo' })
  async dispatch(
    @Param('jobId') jobId: string,
    @Body() dto: DispatchControlDeskJobDto,
    @Req() req: any,
  ) {
    // Subir a la unidad lo hace Logística (permiso de Envíos); Mesa de Control solo guarda en resguardo.
    if (dto.action !== 'store' && !req.user.hasAdminRole) {
      const canLoad = await this.permissionService
        .hasPermission(req.user.id, req.user.tenant_id, 'Shipping', 'Update')
        .catch(() => false);
      if (!canLoad) {
        throw new ForbiddenException('Subir a la unidad lo hace Logística.');
      }
    }
    return this.service.dispatch(jobId, dto, req.user.tenant_id, this.actor(req));
  }

  private actor(req: any) {
    return {
      userId: req.user.id,
      hasAdminRole: Boolean(req.user.hasAdminRole),
    };
  }
}
