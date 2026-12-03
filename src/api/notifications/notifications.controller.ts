import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { TenantContextService } from '../rbac/services/tenant-context.service';
import {
  CreateNotificationRuleDto,
  PreviewPaymentReminderDto,
  QueryNotificationDeliveriesDto,
  SendContractPaymentReminderDto,
  UpdateNotificationRuleDto,
} from './dto/notification.dto';
import { NOTIFICATIONS_ENTITY_CODE } from './notifications.constants';
import { NotificationRulesService } from './services/notification-rules.service';

const entityType = NOTIFICATIONS_ENTITY_CODE;

@ApiTags('Notificaciones')
@ApiBearerAuth()
@Controller('tenant/notifications')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class NotificationsController {
  constructor(
    private readonly rules: NotificationRulesService,
    private readonly tenantContext: TenantContextService,
  ) {}

  @Get('defaults')
  @RequirePermissions({ entityType, action: 'Read' })
  @ApiOperation({ summary: 'Valores sugeridos (horarios, mensaje, variables)' })
  defaults() {
    return this.rules.defaults();
  }

  @Get('rules')
  @RequirePermissions({ entityType, action: 'Read' })
  @ApiOperation({ summary: 'Reglas de notificación de la organización' })
  list() {
    return this.rules.list(this.tenantId());
  }

  @Post('rules/preview')
  @HttpCode(200)
  @RequirePermissions({ entityType, action: 'Read' })
  @ApiOperation({ summary: 'Vista previa con la configuración del editor (no envía)' })
  previewDraft(@Body() dto: PreviewPaymentReminderDto) {
    return this.rules.previewDraft(this.tenantId(), dto);
  }

  @Get('rules/:id')
  @RequirePermissions({ entityType, action: 'Read' })
  findOne(@Param('id') id: string) {
    return this.rules.findOne(this.tenantId(), id);
  }

  @Post('rules')
  @RequirePermissions({ entityType, action: 'Create' })
  create(@Body() dto: CreateNotificationRuleDto) {
    return this.rules.create(this.tenantId(), this.userId(), dto);
  }

  @Patch('rules/:id')
  @RequirePermissions({ entityType, action: 'Update' })
  update(@Param('id') id: string, @Body() dto: UpdateNotificationRuleDto) {
    return this.rules.update(this.tenantId(), id, dto);
  }

  @Delete('rules/:id')
  @RequirePermissions({ entityType, action: 'Delete' })
  remove(@Param('id') id: string) {
    return this.rules.remove(this.tenantId(), id);
  }

  @Get('rules/:id/preview')
  @RequirePermissions({ entityType, action: 'Read' })
  @ApiOperation({ summary: 'Quién recibiría hoy el recordatorio (conteos y totales, no envía)' })
  previewRule(@Param('id') id: string, @Query('include_image') includeImage?: string) {
    return this.rules.previewRule(this.tenantId(), id, includeImage === 'true' || includeImage === '1');
  }

  @Post('rules/:id/send-now')
  @HttpCode(200)
  @RequirePermissions({ entityType, action: 'Send' })
  @ApiOperation({ summary: 'Enviar ahora a todos los clientes con pagos vencidos' })
  sendNow(@Param('id') id: string) {
    return this.rules.sendNow(this.tenantId(), this.userId(), id);
  }

  @Get('deliveries')
  @RequirePermissions({ entityType, action: 'Read' })
  @ApiOperation({ summary: 'Historial de envíos (paginado)' })
  deliveries(@Query() query: QueryNotificationDeliveriesDto) {
    return this.rules.deliveries(this.tenantId(), query);
  }

  @Get('payment-reminders/contracts/:contractId')
  @RequirePermissions({ entityType, action: 'Send' })
  @ApiOperation({ summary: 'Datos para el recordatorio de un contrato (cliente, cuotas, mensaje)' })
  composeForContract(@Param('contractId') contractId: string) {
    return this.rules.composeForContract(this.tenantId(), contractId);
  }

  @Post('payment-reminders/contracts/:contractId/send')
  @HttpCode(200)
  @RequirePermissions({ entityType, action: 'Send' })
  @ApiOperation({ summary: 'Enviar el recordatorio de pago de un contrato' })
  sendForContract(@Param('contractId') contractId: string, @Body() dto: SendContractPaymentReminderDto) {
    return this.rules.sendForContract(this.tenantId(), this.userId(), contractId, dto);
  }

  private tenantId(): string {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) throw new Error('Se requiere el contexto de la organización');
    return tenantId;
  }

  private userId(): string {
    const userId = this.tenantContext.getCurrentUserId();
    if (!userId) throw new Error('Se requiere el contexto de la organización');
    return userId;
  }
}
