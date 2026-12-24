import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { RemoveWarehouseDto } from './dto/remove-warehouse.dto';
import { WarehouseRemovalService } from './services/warehouse-removal.service';

@Controller('tenant/warehouses/:id/removal')
@ApiTags('Inventory Transfers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
export class WarehouseRemovalController {
  constructor(private readonly removal: WarehouseRemovalService) {}

  @Get()
  @RequirePermissions({ entityType: 'FiscalConfiguration', action: 'Update' })
  @ApiOperation({ summary: 'Qué pasa si se quita el almacén: existencia, destinos posibles y qué lo impide' })
  summary(@Param('id') id: string, @Req() req: any) {
    return this.removal.summary(id, req.user.tenant_id);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(
    { entityType: 'FiscalConfiguration', action: 'Update' },
    { entityType: 'Inventory', action: 'Transfer' },
  )
  @ApiOperation({ summary: 'Mover la existencia a otro almacén de la sucursal y dejar este inactivo' })
  remove(@Param('id') id: string, @Body() dto: RemoveWarehouseDto, @Req() req: any) {
    return this.removal.remove(id, dto.destination_warehouse_id, req.user.tenant_id, req.user.id);
  }
}
