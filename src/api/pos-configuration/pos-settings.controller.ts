import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PosSettingsService } from './services/pos-settings.service';
import { UpdatePosSettingsDto } from './dto/update-pos-settings.dto';

/** Configuración › Punto de venta (por organización). */
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('tenant/pos-settings')
@ApiTags('POS settings')
@ApiBearerAuth()
export class PosSettingsController {
  constructor(private readonly settings: PosSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Configuración del punto de venta (la leen el POS y el producto)' })
  get(@Req() req) {
    return this.settings.get(req.user.tenant_id ?? req.user.tenantId);
  }

  @Put()
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Cambiar la configuración del punto de venta' })
  update(@Body() dto: UpdatePosSettingsDto, @Req() req) {
    return this.settings.update(req.user.tenant_id ?? req.user.tenantId, req.user.id ?? req.user.user_id, dto);
  }
}
