import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { UpdateFolioSettingsDto } from './dto/update-folio-settings.dto';
import { FolioSettingsService } from './folio-settings.service';

@ApiTags('Folio settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('tenant/folio-settings')
export class FolioSettingsController {
  constructor(private readonly service: FolioSettingsService) {}

  @Get()
  @RequirePermissions({ entityType: 'FiscalConfiguration', action: 'Read' })
  @ApiOperation({ summary: 'Si los folios se cuentan por razón social' })
  get(@Req() req: any) {
    return this.service.get(req.user.tenant_id);
  }

  @Put()
  @RequirePermissions({ entityType: 'FiscalConfiguration', action: 'Update' })
  @ApiOperation({ summary: 'Contar los folios por razón social o por organización' })
  update(@Body() dto: UpdateFolioSettingsDto, @Req() req: any) {
    return this.service.update(req.user.tenant_id, req.user.id, dto.per_company);
  }
}
