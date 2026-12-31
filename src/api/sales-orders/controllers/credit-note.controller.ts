import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequireAnyPermissions, RequirePermissions } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { PermissionService } from '../../rbac/services/permission.service';
import { ORDER_ACCESS } from '../constants/sales-order-permissions';
import { CreateCreditNoteDto, QueryCreditNotesDto, ResolveCreditNoteDto } from '../dto/credit-note.dto';
import { CreditNoteService } from '../services/credit-note.service';

const READ = [
  { entityType: 'electronic_invoices', action: 'Read' },
  { entityType: 'Accounting', action: 'ViewCollections' },
  ...ORDER_ACCESS.stamp,
];
const APPROVE = { entityType: 'Accounting', action: 'ApproveCreditNotes' };

@ApiTags('Credit notes')
@ApiBearerAuth()
@Controller('tenant/credit-notes')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class CreditNoteController {
  constructor(
    private readonly creditNotes: CreditNoteService,
    private readonly permissions: PermissionService,
  ) {}

  @Get()
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Devoluciones sin nota, solicitudes abiertas y notas timbradas' })
  async list(@Query() query: QueryCreditNotesDto, @Req() req: any) {
    const { tenant_id: tenantId, id: userId } = req.user;
    const canApprove = await this.permissions.hasPermission(userId, tenantId, APPROVE.entityType, APPROVE.action);
    return this.creditNotes.list(tenantId, query, canApprove, userId);
  }

  @Get('pending')
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Cuántas esperan timbre y cuántas autorización' })
  pending(@Req() req: any) {
    return this.creditNotes.pendingCount(req.user.tenant_id);
  }

  @Get('invoices')
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @ApiOperation({ summary: 'Facturas vigentes para hacer una nota' })
  invoices(@Query() query: QueryCreditNotesDto, @Req() req: any) {
    return this.creditNotes.searchInvoices(req.user.tenant_id, query);
  }

  @Get('invoices/:id')
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @ApiOperation({ summary: 'Productos de la factura y lo que se puede acreditar' })
  invoice(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.creditNotes.invoiceDetail(req.user.tenant_id, id);
  }

  @Post()
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @ApiOperation({ summary: 'Guardar la nota: queda lista para timbrar o espera autorización' })
  create(@Body() dto: CreateCreditNoteDto, @Req() req: any) {
    return this.creditNotes.create(req.user.tenant_id, req.user.id, dto);
  }

  @Post(':id/stamp')
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @ApiOperation({ summary: 'Timbrar la nota' })
  stamp(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.creditNotes.stamp(req.user.tenant_id, req.user.id, id);
  }

  @Post(':id/resolve')
  @HttpCode(204)
  @RequirePermissions(APPROVE)
  @ApiOperation({ summary: 'Autorizar o rechazar un reclamo' })
  resolve(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ResolveCreditNoteDto, @Req() req: any) {
    return this.creditNotes.resolve(req.user.tenant_id, req.user.id, id, dto.approve, dto.note);
  }

  @Post(':id/discard')
  @HttpCode(204)
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @ApiOperation({ summary: 'Quitar una nota sin timbrar' })
  discard(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.creditNotes.discard(req.user.tenant_id, id);
  }
}
