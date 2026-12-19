import { Controller, ForbiddenException, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TenantModuleValidationGuard } from '../auth/tenant-module-validation.guard';
import { userHasJwtPermission } from '../rbac/utils/jwt-permission.util';
import { ErrorLogsService } from './error-logs.service';

/** Solo la organización del usuario: tenant_id sale del token, nunca de la petición. */
@ApiTags('Errores del sistema')
@ApiBearerAuth()
@Controller('tenant/error-logs')
@UseGuards(JwtAuthGuard, TenantModuleValidationGuard)
export class ErrorLogsController {
  constructor(private readonly errorLogs: ErrorLogsService) {}

  @Get()
  @ApiOperation({ summary: 'Errores del servidor de la organización actual' })
  list(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('route') route?: string,
  ) {
    this.assertAccess(req);
    return this.errorLogs.list(req.user.tenant_id, {
      page: Number(page) || 1,
      limit: Number(limit) || 25,
      search,
      from: isDate(from) ? from : undefined,
      to: isDate(to) ? to : undefined,
      route: route?.trim() || undefined,
    });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Resumen de errores de la organización actual' })
  stats(@Req() req: any) {
    this.assertAccess(req);
    return this.errorLogs.stats(req.user.tenant_id);
  }

  /** Administradores o quien administra la configuración de la organización. */
  private assertAccess(req: any): void {
    const user = req.user;
    if (!user?.tenant_id) throw new ForbiddenException('Sin organización');
    const adminRole = Array.isArray(user.roles) && user.roles.some((role: any) => role?.isAdmin === true);
    const allowed =
      !!user.hasAdminRole ||
      adminRole ||
      userHasJwtPermission(user, 'error_logs', 'Read') ||
      userHasJwtPermission(user, 'settings', 'Update') ||
      userHasJwtPermission(user, 'roles', 'Update');
    if (!allowed) {
      throw new ForbiddenException('No tienes permiso para ver los errores del sistema');
    }
  }
}

function isDate(value?: string): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);
}
