import { Body, Controller, Delete, Get, Param, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermission } from '../rbac/decorators/require-permissions.decorator';
import { AssignFreightListDto, SaveFreightListDto } from './dto/freight-list.dto';
import { FreightListService } from './freight-list.service';

@ApiTags('Freight Lists')
@ApiBearerAuth()
@Controller('tenant/freight-lists')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class FreightListController {
  constructor(private readonly service: FreightListService) {}

  @Get()
  @RequirePermission('Product', 'Read')
  @ApiOperation({ summary: 'Listas de flete con sus productos' })
  findAll(@Request() req) {
    return this.service.findAll(req.user.tenant_id);
  }

  @Get('pos')
  @RequirePermission('inventory', 'read')
  @ApiOperation({ summary: 'Flete para el punto de venta: servicio FLETE y listas activas' })
  posConfig(@Request() req) {
    return this.service.posConfig(req.user.tenant_id);
  }

  @Post()
  @RequirePermission('Product', 'Create')
  @ApiOperation({ summary: 'Crear lista de flete' })
  create(@Body() dto: SaveFreightListDto, @Request() req) {
    return this.service.create(dto, req.user.tenant_id);
  }

  @Patch('assign')
  @RequirePermission('Product', 'Update')
  @ApiOperation({ summary: 'Activar una lista en varios productos (null la quita)' })
  assign(@Body() dto: AssignFreightListDto, @Request() req) {
    return this.service.assign(dto, req.user.tenant_id);
  }

  @Patch(':id')
  @RequirePermission('Product', 'Update')
  @ApiOperation({ summary: 'Actualizar lista de flete' })
  update(@Param('id') id: string, @Body() dto: SaveFreightListDto, @Request() req) {
    return this.service.update(id, dto, req.user.tenant_id);
  }

  @Delete(':id')
  @RequirePermission('Product', 'Delete')
  @ApiOperation({ summary: 'Eliminar lista de flete' })
  remove(@Param('id') id: string, @Request() req) {
    return this.service.remove(id, req.user.tenant_id);
  }
}
