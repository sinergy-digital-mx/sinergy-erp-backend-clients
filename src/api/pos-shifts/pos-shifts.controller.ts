import {
  CancellationTarget,
  CancellationUser,
  PosCancellationsService,
} from '../pos-cancellations/pos-cancellations.service';
import {
  CancellationTargetDto,
  CreateCancellationRequestDto,
  RejectCancellationRequestDto,
} from '../pos-cancellations/dto/cancellation-request.dto';
import {
  Controller,
  Get,
  Inject,
  forwardRef,
  Post,
  Patch,
  Put,
  Sse,
  MessageEvent,
  Body,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import {
  RequireAnyPermissions,
  RequirePermissions,
} from '../rbac/decorators/require-permissions.decorator';
import { PosShiftsService } from './pos-shifts.service';
import { QuotationAdvanceInvoiceService } from '../quotations/services/quotation-advance-invoice.service';
import { ValidateSellerCodeDto } from './dto/validate-seller-code.dto';
import { OpenDailyShiftDto } from './dto/open-daily-shift.dto';
import { CreatePartialShiftDto } from './dto/create-partial-shift.dto';
import { QueryDailyShiftDto } from './dto/query-daily-shift.dto';
import { QueryPosBranchDto } from './dto/query-pos-branch.dto';
import { QueryPosFolioQuotationsDto } from './dto/query-pos-folio-quotations.dto';
import { CloseDailyShiftDto } from './dto/close-daily-shift.dto';
import { CollectPosSaleDto } from './dto/collect-pos-sale.dto';
import { PosCreditPaymentService } from './services/pos-credit-payment.service';
import { RegisterCreditPaymentDto } from './dto/register-credit-payment.dto';
import { RegisterPosAbonoDto } from './dto/register-pos-abono.dto';
import { QueryCollectedSalesDto } from './dto/query-collected-sales.dto';
import { ReplacePosSaleCartDto } from './dto/replace-pos-sale-cart.dto';
import { SendQuotationToCajaDto } from './dto/send-quotation-to-caja.dto';
import { UpdatePosCustomerDto } from './dto/update-pos-customer.dto';
import { RecallFromCajaDto } from './dto/recall-from-caja.dto';
import { PosCajaRecallHub } from './pos-caja-recall.hub';
import { CreateCashOutflowDto } from './dto/create-cash-outflow.dto';
import { interval, merge, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@ApiTags('POS - Shifts')
@Controller('tenant/pos')
@UseGuards(JwtAuthGuard, PermissionGuard)
@ApiBearerAuth()
export class PosShiftsController {
  constructor(
    private readonly posShiftsService: PosShiftsService,
    @Inject(forwardRef(() => QuotationAdvanceInvoiceService))
    private readonly quotationAdvances: QuotationAdvanceInvoiceService,
    private readonly cajaRecallHub: PosCajaRecallHub,
    private readonly creditPayments: PosCreditPaymentService,
    private readonly cancellations: PosCancellationsService,
  ) {}

  @Post('validate-seller-code')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Validar código de vendedor',
    description:
      'El usuario POS autenticado envía el código numérico del vendedor y recibe su información',
  })
  @ApiBody({ type: ValidateSellerCodeDto })
  async validateSellerCode(@Body() dto: ValidateSellerCodeDto, @Req() req: any) {
    return this.posShiftsService.validateSellerCode(
      req.user.tenant_id,
      req.user.id,
      dto.code,
      dto.billing_branch_id,
    );
  }

  @Post('validate-cashier-code')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Validar código de quien cobra',
    description:
      'En la terminal de caja, el código de una persona de caja o de ventas. El cobro queda a su nombre.',
  })
  @ApiBody({ type: ValidateSellerCodeDto })
  async validateCashierCode(@Body() dto: ValidateSellerCodeDto, @Req() req: any) {
    return this.posShiftsService.validateCashierCode(
      req.user.tenant_id,
      req.user.id,
      dto.code,
      dto.billing_branch_id,
    );
  }

  @Get('daily-shift/current')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Obtener corte global abierto de la sucursal',
    description:
      'Si el corte abierto es de un día anterior, incluye unclosed_shift_alert para forzar el cierre antes de continuar.',
  })
  async getCurrentDailyShift(@Query() query: QueryPosBranchDto, @Req() req: any) {
    return this.posShiftsService.getCurrentDailyShiftResponse(
      req.user.tenant_id,
      req.user.id,
      query.billing_branch_id,
    );
  }

  @Post('daily-shift/open')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Abrir corte global del día',
    description: 'Solo terminales POS de tipo COBRANZA',
  })
  async openDailyShift(@Body() dto: OpenDailyShiftDto, @Req() req: any) {
    const { shift, queued_sales_assigned } = await this.posShiftsService.openDailyShift(
      req.user.tenant_id,
      req.user.id,
      dto,
    );

    return {
      message: 'Corte global abierto correctamente',
      daily_shift: shift,
      queued_sales_assigned,
    };
  }

  @Get('daily-shifts')
  @RequirePermissions({ entityType: 'PosShift', action: 'Read' })
  @ApiOperation({ summary: 'Listar cortes globales' })
  async findDailyShifts(@Query() query: QueryDailyShiftDto, @Req() req: any) {
    const shifts = await this.posShiftsService.findDailyShifts(
      req.user.tenant_id,
      query,
    );
    return { daily_shifts: shifts };
  }

  @Get('daily-shift/:id')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiParam({ name: 'id', description: 'Daily shift ID' })
  async findDailyShiftById(@Param('id') id: string, @Req() req: any) {
    return {
      daily_shift: await this.posShiftsService.findDailyShiftById(
        id,
        req.user.tenant_id,
      ),
    };
  }

  @Get('daily-shift/:id/ticket')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'Accounting', action: 'Read' },
  )
  @ApiOperation({ summary: 'Ticket del corte global, o de un parcial con ?partial=N' })
  async getDailyShiftTicket(
    @Param('id') id: string,
    @Query('partial') partial: string | undefined,
    @Req() req: any,
  ) {
    return {
      ticket: await this.posShiftsService.getDailyShiftTicket(
        id,
        req.user.tenant_id,
        partial ? Number(partial) : undefined,
      ),
    };
  }

  @Post('daily-shift/:id/partial-shifts')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Registrar corte parcial con denominaciones' })
  async createPartialShift(
    @Param('id') id: string,
    @Body() dto: CreatePartialShiftDto,
    @Req() req: any,
  ) {
    const partial = await this.posShiftsService.createPartialShift(
      req.user.tenant_id,
      req.user.id,
      id,
      dto,
    );

    return {
      message: 'Corte parcial registrado correctamente',
      partial_shift: partial,
    };
  }

  @Post('daily-shift/:id/cash-outflows')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Salida de dinero de caja (Gasto o Vale, con comentario)' })
  async createCashOutflow(
    @Param('id') id: string,
    @Body() dto: CreateCashOutflowDto,
    @Req() req: any,
  ) {
    const outflow = await this.posShiftsService.createCashOutflow(
      req.user.tenant_id,
      req.user.id,
      id,
      dto,
      req.user.id,
    );
    return { message: 'Salida de dinero registrada', outflow };
  }

  @Patch('daily-shift/:id/close')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Cerrar corte global del día' })
  async closeDailyShift(
    @Param('id') id: string,
    @Body() dto: CloseDailyShiftDto,
    @Req() req: any,
  ) {
    const shift = await this.posShiftsService.closeDailyShift(
      req.user.tenant_id,
      req.user.id,
      id,
      dto,
    );

    return {
      message: 'Corte global cerrado correctamente',
      daily_shift: shift,
    };
  }

  @Get('pending-sales')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Ventas y anticipos pendientes de cobro',
    description:
      'Solo terminal COBRANZA. Órdenes Surtida + Pendiente y cotizaciones con anticipo por cobrar de la sucursal.',
  })
  async getPendingSales(@Query() query: QueryPosBranchDto, @Req() req: any) {
    const sales = await this.posShiftsService.getPendingSales(
      req.user.tenant_id,
      req.user.id,
      query.billing_branch_id,
    );
    return { pending_sales: sales };
  }

  @Get('sales-in-progress')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Tickets POS reintegrados a ventas',
    description: 'Solo terminal VENTAS. Órdenes pos_stage=ventas de la sucursal.',
  })
  async getSalesInProgress(@Query() query: QueryPosBranchDto, @Req() req: any) {
    const sales = await this.posShiftsService.getSalesInProgress(
      req.user.tenant_id,
      req.user.id,
      query.billing_branch_id,
    );
    return { sales_in_progress: sales };
  }

  @Get('folio-quotations')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Cotizaciones de la sucursal para Folios',
    description:
      'Terminal de ventas. Lista las cotizaciones de la sucursal y la razón social, sin limitarlas al usuario que inició sesión.',
  })
  listFolioQuotations(@Query() query: QueryPosFolioQuotationsDto, @Req() req: any) {
    return this.posShiftsService.listFolioQuotations(
      req.user.tenant_id,
      req.user.id,
      query,
    );
  }

  @Get('collected-sales')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Ventas cobradas del corte',
    description:
      'Solo terminal COBRANZA. Lista órdenes ya cobradas del corte abierto de la sucursal (o de daily_shift_id indicado).',
  })
  async getCollectedSales(@Query() query: QueryCollectedSalesDto, @Req() req: any) {
    return this.posShiftsService.getCollectedSales(
      req.user.tenant_id,
      req.user.id,
      query.daily_shift_id,
      query.billing_branch_id,
    );
  }

  @Post('sales/:salesOrderId/collect')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Cobrar venta pendiente',
    description:
      'Solo terminal COBRANZA. Registra método de pago, cliente y marca la orden como Pagada.',
  })
  @ApiBody({ type: CollectPosSaleDto })
  async collectSale(
    @Param('salesOrderId') salesOrderId: string,
    @Body() dto: CollectPosSaleDto,
    @Req() req: any,
  ) {
    return this.posShiftsService.collectSale(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
      dto,
    );
  }

  @Get('direct-cortes')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'PosShift', action: 'Read' },
  )
  @ApiOperation({
    summary: 'Venta directa: cortes del día',
    description: 'Lista los cortes de la sucursal en la fecha (hoy por defecto) más el abierto, con ventas y total.',
  })
  async listDirectSaleCortes(
    @Query('billing_branch_id') billingBranchId: string | undefined,
    @Query('date') date: string | undefined,
    @Req() req: any,
  ) {
    return this.posShiftsService.listDirectSaleCortes(req.user.tenant_id, req.user.id, billingBranchId, date);
  }

  @Post('direct-cortes/open')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'PosShift', action: 'Update' },
  )
  @ApiOperation({ summary: 'Venta directa: iniciar corte (falla si ya hay uno abierto)' })
  async openDirectSaleCorte(@Body() body: { billing_branch_id?: string }, @Req() req: any) {
    return this.posShiftsService.openDirectSaleCorte(
      req.user.tenant_id,
      req.user.id,
      typeof body?.billing_branch_id === 'string' ? body.billing_branch_id : undefined,
    );
  }

  @Post('direct-cortes/:id/close')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'PosShift', action: 'Update' },
  )
  @ApiOperation({ summary: 'Venta directa: cerrar corte; regresa el ticket con todas sus ventas' })
  async closeDirectSaleCorte(@Param('id') id: string, @Req() req: any) {
    return this.posShiftsService.closeDirectSaleCorte(req.user.tenant_id, req.user.id, id);
  }

  @Get('direct-cortes/:id/ticket')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'PosShift', action: 'Read' },
  )
  @ApiOperation({ summary: 'Venta directa: ticket de un corte para reimprimir' })
  async getDirectSaleCorteTicket(@Param('id') id: string, @Req() req: any) {
    return this.posShiftsService.getDirectSaleCorteTicket(req.user.tenant_id, req.user.id, id);
  }

  @Post('sales/:salesOrderId/direct-collect')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'PosShift', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Venta directa: marcar pagada en efectivo',
    description:
      'Solo con el submódulo pos_direct_sale. La terminal de ventas cobra en efectivo el saldo completo, sin caja.',
  })
  async directCollectSale(
    @Param('salesOrderId') salesOrderId: string,
    @Body() body: { billing_branch_id?: string },
    @Req() req: any,
  ) {
    return this.posShiftsService.directCollectSale(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
      typeof body?.billing_branch_id === 'string' ? body.billing_branch_id : undefined,
    );
  }

  @Get('credit-payments/customers')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Clientes con créditos por pagar (busca por nombre, RFC o folio)' })
  async listCreditCustomers(
    @Req() req: any,
    @Query('billing_branch_id') branchId?: string,
    @Query('search') search?: string,
  ) {
    return { customers: await this.creditPayments.listCustomers(req.user.tenant_id, req.user.id, branchId, search) };
  }

  @Get('credit-payments/customers/:customerId/orders')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Órdenes a crédito con saldo de un cliente, la más vieja primero' })
  async listCreditOrders(
    @Param('customerId') customerId: string,
    @Req() req: any,
    @Query('billing_branch_id') branchId?: string,
  ) {
    return this.creditPayments.listOrders(req.user.tenant_id, req.user.id, Number(customerId) || 0, branchId);
  }

  @Get('credit-payments/orders/:orderId')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Productos y pagos de una orden a crédito' })
  async getCreditOrder(@Param('orderId') orderId: string, @Req() req: any, @Query('billing_branch_id') branchId?: string) {
    return this.creditPayments.orderDetail(req.user.tenant_id, req.user.id, orderId, branchId);
  }

  @Get('credit-payments')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Últimos cobros de créditos de la sucursal' })
  async listCreditPayments(@Req() req: any, @Query('billing_branch_id') branchId?: string) {
    return { payments: await this.creditPayments.listRecent(req.user.tenant_id, req.user.id, branchId) };
  }

  @Get('credit-payments/:id')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Cobro de créditos con su recibo para reimprimir' })
  async getCreditPayment(@Param('id') id: string, @Req() req: any, @Query('billing_branch_id') branchId?: string) {
    return this.creditPayments.findOne(req.user.tenant_id, req.user.id, id, branchId);
  }

  @Post('credit-payments')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Cobrar varios créditos con un solo pago',
    description:
      'Baja el saldo de cada orden, deja el dinero en el corte abierto (aparte) y timbra un complemento de pago para las facturas PPD.',
  })
  @ApiBody({ type: RegisterCreditPaymentDto })
  async registerCreditPayment(@Body() dto: RegisterCreditPaymentDto, @Req() req: any) {
    return this.creditPayments.register(req.user.tenant_id, req.user.id, dto);
  }

  @Post('credit-payments/:id/complement')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Volver a timbrar el complemento de pago pendiente' })
  async retryCreditComplement(
    @Param('id') id: string,
    @Req() req: any,
    @Query('billing_branch_id') branchId?: string,
  ) {
    return this.creditPayments.retryComplement(req.user.tenant_id, req.user.id, id, branchId);
  }

  @Post('sales/:salesOrderId/abono')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Abonar orden con saldo',
    description:
      'Solo terminal de caja. Registra el pago en la orden y el dinero en el corte abierto. Sin corte abierto no se registra.',
  })
  @ApiBody({ type: RegisterPosAbonoDto })
  async registerAbono(
    @Param('salesOrderId') salesOrderId: string,
    @Body() dto: RegisterPosAbonoDto,
    @Req() req: any,
  ) {
    return this.posShiftsService.registerAbono(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
      dto,
    );
  }

  @Post('quotations/:quotationId/collect-advance')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Cobrar anticipo de una cotización',
    description:
      'Cobra el monto pedido en la cotización, lo mete al corte abierto y timbra la factura de anticipo.',
  })
  @ApiBody({ type: CollectPosSaleDto })
  async collectQuotationAdvance(
    @Param('quotationId') quotationId: string,
    @Body() dto: CollectPosSaleDto,
    @Req() req: any,
  ) {
    return this.quotationAdvances.collectFromPos(
      quotationId,
      req.user.tenant_id,
      req.user.id,
      dto,
    );
  }

  @Post('sales/:salesOrderId/cancel')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Update' },
    { entityType: 'pos', action: 'CreateSale' },
    { entityType: 'pos', action: 'ReturnToSales' },
    { entityType: 'PosShift', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Cancelar ticket en caja',
    description:
      'Cancela la venta (regresa existencia). Si viene de un anticipo, cancela también sus facturas, el cobro y la cotización.',
  })
  async cancelPendingSale(
    @Param('salesOrderId') salesOrderId: string,
    @Req() req: any,
  ) {
    return this.cancelTarget(req.user, { sales_order_id: salesOrderId });
  }

  @Post('quotations/:quotationId/cancel')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Update' },
    { entityType: 'pos', action: 'CreateSale' },
    { entityType: 'pos', action: 'ReturnToSales' },
    { entityType: 'PosShift', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Cancelar anticipo desde POS',
    description:
      'Cancela facturas del anticipo, el cobro del corte, la venta ligada (libera existencia) y la cotización.',
  })
  async cancelPendingQuotation(
    @Param('quotationId') quotationId: string,
    @Req() req: any,
  ) {
    return this.cancelTarget(req.user, { quotation_id: quotationId });
  }

  @Get('cancellation-requests')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Read' },
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'sales_orders', action: 'Read' },
  )
  @ApiOperation({ summary: 'Cancelaciones por autorizar de la sucursal' })
  async listCancellationRequests(@Query() query: QueryPosBranchDto, @Req() req: any) {
    const branchId = await this.posShiftsService.resolveUserBranchId(
      req.user.tenant_id,
      req.user.id,
      query.billing_branch_id,
    );
    return {
      can_authorize: this.cancellations.canAuthorize(req.user),
      requests: await this.cancellations.list(req.user.tenant_id, { branchId }),
    };
  }

  @Get('cancellation-requests/policy')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Read' },
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'sales_orders', action: 'Read' },
  )
  @ApiOperation({ summary: 'Si el usuario puede cancelar o debe solicitarlo, y su solicitud pendiente' })
  async cancellationPolicy(@Query() query: CancellationTargetDto, @Req() req: any) {
    return this.cancellations.policy(req.user, query);
  }

  @Post('cancellation-requests')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Read' },
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'sales_orders', action: 'Read' },
  )
  @ApiOperation({ summary: 'Solicitar la cancelación de una venta o un anticipo' })
  async requestCancellation(@Body() dto: CreateCancellationRequestDto, @Req() req: any) {
    return this.cancellations.request(req.user, dto, dto.reason);
  }

  @Post('cancellation-requests/:id/approve')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Read' },
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'sales_orders', action: 'Read' },
  )
  @ApiOperation({ summary: 'Autorizar: cancela la venta o el anticipo (solo gerentes)' })
  async approveCancellation(@Param('id') id: string, @Req() req: any) {
    await this.cancellations.assertCanCancel(req.user);
    return this.cancelTarget(req.user, await this.cancellations.findPending(req.user.tenant_id, id));
  }

  @Post('cancellation-requests/:id/reject')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Read' },
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'sales_orders', action: 'Read' },
  )
  @ApiOperation({ summary: 'Rechazar la solicitud: la venta sigue igual (solo gerentes)' })
  async rejectCancellation(
    @Param('id') id: string,
    @Body() dto: RejectCancellationRequestDto,
    @Req() req: any,
  ) {
    return this.cancellations.reject(req.user, id, dto.note);
  }

  private async cancelTarget(user: CancellationUser, target: CancellationTarget) {
    await this.cancellations.assertCanCancel(user);
    const result = target.sales_order_id
      ? await this.posShiftsService.cancelPendingSale(user.tenant_id, user.id, target.sales_order_id)
      : await this.posShiftsService.cancelPendingQuotation(user.tenant_id, user.id, target.quotation_id!);
    await this.cancellations.recordCancelled(user, {
      sales_order_id: target.sales_order_id,
      quotation_id: target.quotation_id,
    });
    return result;
  }

  @Post('sales/:salesOrderId/return-to-sales')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'pos', action: 'CreateSale' },
    { entityType: 'pos', action: 'ReturnToSales' },
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'PosShift', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Regresar ticket de caja a ventas',
    description:
      'Solo terminal de caja. El folio sale de pendientes para que Ventas edite productos.',
  })
  async returnSaleToVentas(
    @Param('salesOrderId') salesOrderId: string,
    @Req() req: any,
  ) {
    return this.posShiftsService.returnSaleToVentas(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
    );
  }

  @Post('quotations/:quotationId/return-to-sales')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'pos', action: 'CreateSale' },
    { entityType: 'pos', action: 'ReturnToSales' },
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'PosShift', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Regresar anticipo de caja a ventas',
    description:
      'Solo terminal de caja. La cotización sale de por cobrar para que Ventas corrija y la reenvíe.',
  })
  async returnQuotationToVentas(
    @Param('quotationId') quotationId: string,
    @Req() req: any,
  ) {
    return this.posShiftsService.returnQuotationToVentas(
      req.user.tenant_id,
      req.user.id,
      quotationId,
    );
  }

  @Get('sales-in-caja')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Ventas que están en caja',
    description: 'Solo terminal VENTAS. Misma lista que pendientes de cobro, para regresarlas a ventas.',
  })
  async getSalesAwaitingCaja(@Query() query: QueryPosBranchDto, @Req() req: any) {
    const sales = await this.posShiftsService.getSalesAwaitingCaja(
      req.user.tenant_id,
      req.user.id,
      query.billing_branch_id,
    );
    return { sales_in_caja: sales };
  }

  @Post('sales/:salesOrderId/recall-from-caja')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'pos', action: 'CreateSale' },
    { entityType: 'pos', action: 'ReturnToSales' },
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'PosShift', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Ventas regresa un folio que está en caja',
    description: 'Sale de POS Caja. Si caja lo tenía abierto, el siguiente latido se lo quita.',
  })
  async recallSaleFromCaja(
    @Param('salesOrderId') salesOrderId: string,
    @Body() dto: RecallFromCajaDto,
    @Req() req: any,
  ) {
    return this.posShiftsService.recallSaleFromCaja(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
      dto?.seller_user_id,
    );
  }

  @Post('quotations/:quotationId/recall-from-caja')
  @RequireAnyPermissions(
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'pos', action: 'CreateSale' },
    { entityType: 'pos', action: 'ReturnToSales' },
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'PosShift', action: 'Update' },
  )
  @ApiOperation({ summary: 'Ventas regresa un anticipo que está en caja' })
  async recallQuotationFromCaja(
    @Param('quotationId') quotationId: string,
    @Body() dto: RecallFromCajaDto,
    @Req() req: any,
  ) {
    return this.posShiftsService.recallQuotationFromCaja(
      req.user.tenant_id,
      req.user.id,
      quotationId,
      dto?.seller_user_id,
    );
  }

  @Sse('caja-recalls')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
    { entityType: 'pos', action: 'Read' },
  )
  @ApiOperation({
    summary: 'Aviso en vivo de la cola de caja',
    description:
      'Canal de texto que caja mantiene abierto. Llega arrived cuando Ventas manda un folio, y recalled cuando lo regresa.',
  })
  cajaRecalls(@Query() query: QueryPosBranchDto, @Req() req: any): Observable<MessageEvent> {
    const tenantId = req.user.tenant_id as string;
    const branchId = query.billing_branch_id ?? null;
    return merge(
      interval(15000).pipe(map(() => ({ data: { type: 'ping' } }))),
      this.cajaRecallHub.stream(tenantId, branchId).pipe(
        map((event) => ({
          data: {
            type: event.type,
            id: event.id,
            kind: event.kind,
            folio: event.folio,
            recalled_by_name: event.recalledByName,
            branch_id: event.branchId,
          },
        })),
      ),
    );
  }

  @Post('sales/:salesOrderId/caja-presence')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Caja avisa que tiene el folio abierto' })
  async touchSaleCajaPresence(@Param('salesOrderId') salesOrderId: string, @Req() req: any) {
    return this.posShiftsService.touchSaleCajaPresence(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
    );
  }

  @Post('sales/:salesOrderId/caja-release')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Caja suelta el folio' })
  async releaseSaleCajaPresence(@Param('salesOrderId') salesOrderId: string, @Req() req: any) {
    return this.posShiftsService.releaseSaleCajaPresence(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
    );
  }

  @Post('quotations/:quotationId/caja-presence')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Caja avisa que tiene el anticipo abierto' })
  async touchQuotationCajaPresence(@Param('quotationId') quotationId: string, @Req() req: any) {
    return this.posShiftsService.touchQuotationCajaPresence(
      req.user.tenant_id,
      req.user.id,
      quotationId,
    );
  }

  @Post('quotations/:quotationId/caja-release')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Caja suelta el anticipo' })
  async releaseQuotationCajaPresence(@Param('quotationId') quotationId: string, @Req() req: any) {
    return this.posShiftsService.releaseQuotationCajaPresence(
      req.user.tenant_id,
      req.user.id,
      quotationId,
    );
  }

  @Patch('sales/:salesOrderId/customer')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Cambia el cliente de una orden POS sin cobrar' })
  @ApiBody({ type: UpdatePosCustomerDto })
  async updateSaleCustomer(
    @Param('salesOrderId') salesOrderId: string,
    @Body() dto: UpdatePosCustomerDto,
    @Req() req: any,
  ) {
    return this.posShiftsService.updateSaleCustomer(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
      dto,
    );
  }

  @Patch('quotations/:quotationId/customer')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Update' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Cambia el cliente de un anticipo POS sin cobrar' })
  @ApiBody({ type: UpdatePosCustomerDto })
  async updateQuotationCustomer(
    @Param('quotationId') quotationId: string,
    @Body() dto: UpdatePosCustomerDto,
    @Req() req: any,
  ) {
    return this.posShiftsService.updateQuotationCustomer(
      req.user.tenant_id,
      req.user.id,
      quotationId,
      dto,
    );
  }

  @Put('sales/:salesOrderId/cart')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Reemplazar carrito de un ticket en ventas',
    description: 'Solo terminal VENTAS y pos_stage=ventas. Ajusta inventario.',
  })
  @ApiBody({ type: ReplacePosSaleCartDto })
  async replaceSaleCart(
    @Param('salesOrderId') salesOrderId: string,
    @Body() dto: ReplacePosSaleCartDto,
    @Req() req: any,
  ) {
    return this.posShiftsService.replaceSaleCart(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
      dto,
      req.user,
    );
  }

  @Post('sales/:salesOrderId/send-to-caja')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Reenviar ticket editado a caja',
    description: 'Solo terminal VENTAS. El folio vuelve a pendientes de cobro.',
  })
  async sendSaleToCaja(
    @Param('salesOrderId') salesOrderId: string,
    @Req() req: any,
  ) {
    return this.posShiftsService.sendSaleToCaja(
      req.user.tenant_id,
      req.user.id,
      salesOrderId,
    );
  }

  @Post('quotations/:quotationId/send-to-caja')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Reenviar anticipo de cotización a caja',
    description:
      'Solo terminal VENTAS y pos_stage=ventas. Puede corregir productos y el monto del anticipo.',
  })
  @ApiBody({ type: SendQuotationToCajaDto })
  async sendQuotationToCaja(
    @Param('quotationId') quotationId: string,
    @Body() dto: SendQuotationToCajaDto,
    @Req() req: any,
  ) {
    return this.posShiftsService.sendQuotationToCaja(
      req.user.tenant_id,
      req.user.id,
      quotationId,
      dto,
      req.user,
    );
  }

  @Get('sales/:salesOrderId/collection')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({ summary: 'Detalle de cobro de una venta POS' })
  async getSaleCollection(
    @Param('salesOrderId') salesOrderId: string,
    @Req() req: any,
  ) {
    return this.posShiftsService.getSaleCollection(
      req.user.tenant_id,
      salesOrderId,
    );
  }

  @Get('sales/:salesOrderId/receipt')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Ticket térmico ESC/POS de venta cobrada',
    description:
      'Devuelve el ticket guardado al cobrar. Si la venta ya está cobrada y el archivo no existe, lo genera.',
  })
  async getSaleReceipt(
    @Param('salesOrderId') salesOrderId: string,
    @Req() req: any,
  ) {
    return this.posShiftsService.getSaleReceipt(
      req.user.tenant_id,
      salesOrderId,
      req.user.id,
    );
  }

  @Get('sales/:salesOrderId/receipt/raw')
  @RequireAnyPermissions(
    { entityType: 'PosShift', action: 'Read' },
    { entityType: 'pos', action: 'Read' },
    { entityType: 'pos', action: 'Create' },
    { entityType: 'pos', action: 'Update' },
  )
  @ApiOperation({
    summary: 'Bytes ESC/POS del ticket (binario)',
    description: 'application/octet-stream para impresión RAW Bixolon.',
  })
  async getSaleReceiptRaw(
    @Param('salesOrderId') salesOrderId: string,
    @Req() req: any,
    @Res() res: any,
  ) {
    return this.posShiftsService.getSaleReceiptRaw(
      req.user.tenant_id,
      salesOrderId,
      res,
    );
  }
}
