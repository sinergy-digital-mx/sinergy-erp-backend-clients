import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequirePermissions } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { InvoiceRemissionsDto, PayRemissionsDto } from '../dto/remission.dto';
import { RemissionService } from '../services/remission.service';

@ApiTags('Remissions')
@ApiBearerAuth()
@Controller('tenant/remissions')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class RemissionController {
  constructor(private readonly remissions: RemissionService) {}

  @Get('customers')
  @RequirePermissions({ entityType: 'Accounting', action: 'Read' })
  @ApiOperation({ summary: 'Clientes con remisiones por facturar o por pagar' })
  customers(@Req() req: any, @Query('search') search?: string) {
    return this.remissions.customers(req.user.tenant_id, search);
  }

  @Get('customers/:customerId')
  @RequirePermissions({ entityType: 'Accounting', action: 'Read' })
  @ApiOperation({ summary: 'Remisiones abiertas de un cliente' })
  orders(@Param('customerId', ParseIntPipe) customerId: number, @Req() req: any) {
    return this.remissions.orders(req.user.tenant_id, customerId);
  }

  @Post('invoice')
  @RequirePermissions(
    { entityType: 'Accounting', action: 'Read' },
    { entityType: 'electronic_invoices', action: 'Stamp' },
  )
  @ApiOperation({ summary: 'Facturar varias remisiones en un solo CFDI' })
  invoice(@Body() dto: InvoiceRemissionsDto, @Req() req: any) {
    return this.remissions.invoice(req.user.tenant_id, req.user.id, dto);
  }

  @Post('payment')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'Accounting', action: 'Read' })
  @ApiOperation({ summary: 'Registrar un pago para varias remisiones' })
  pay(@Body() dto: PayRemissionsDto, @Req() req: any) {
    return this.remissions.pay(req.user.tenant_id, req.user.id, dto);
  }
}
