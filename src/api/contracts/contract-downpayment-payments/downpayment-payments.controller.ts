import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Res,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequirePermissions } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { TenantContextService } from '../../rbac/services/tenant-context.service';
import { RecordPartialPaymentDto } from '../dto/record-partial-payment.dto';
import { CreateManualDownpaymentPaymentDto } from './dto/create-manual-downpayment-payment.dto';
import { GenerateDownpaymentPaymentsDto } from './dto/generate-downpayment-payments.dto';
import { UpdateDownpaymentPaymentDto } from './dto/update-downpayment-payment.dto';
import { UpdateDownpaymentTargetDto } from './dto/update-downpayment-target.dto';
import { DownpaymentPaymentsService } from './downpayment-payments.service';
import { PaymentReceiptService, attachmentDisposition } from '../contract-payments/payment-receipt.service';
import { PaymentReceiptWhatsappService } from '../contract-payments/payment-receipt-whatsapp.service';
import { SendPaymentReceiptWhatsappDto } from '../contract-payments/dto/send-payment-receipt-whatsapp.dto';
import { WHATSAPP_ENTITY_CODE } from '../../whatsapp/whatsapp.constants';

@Controller('tenant/contracts/:contractId/downpayment-payments')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class DownpaymentPaymentsController {
  constructor(
    private readonly downpaymentPaymentsService: DownpaymentPaymentsService,
    private readonly paymentReceiptService: PaymentReceiptService,
    private readonly paymentReceiptWhatsappService: PaymentReceiptWhatsappService,
    private readonly tenantContext: TenantContextService,
  ) {}

  @Post()
  @RequirePermissions({ entityType: 'Contract', action: 'Create' })
  async createManual(
    @Param('contractId') contractId: string,
    @Body() dto: CreateManualDownpaymentPaymentDto,
  ) {
    return this.downpaymentPaymentsService.createManualDownpaymentPayment(
      this.getTenantIdOrThrow(),
      contractId,
      dto,
    );
  }

  @Post('generate')
  @RequirePermissions({ entityType: 'Contract', action: 'Create' })
  async generate(
    @Param('contractId') contractId: string,
    @Body() dto: GenerateDownpaymentPaymentsDto,
  ) {
    return this.downpaymentPaymentsService.generateDownpaymentPayments(
      this.getTenantIdOrThrow(),
      contractId,
      dto ?? {},
    );
  }

  @Put('target')
  @RequirePermissions({ entityType: 'Contract', action: 'Update' })
  async updateTarget(
    @Param('contractId') contractId: string,
    @Body() dto: UpdateDownpaymentTargetDto,
  ) {
    return this.downpaymentPaymentsService.updateDownpaymentTarget(
      this.getTenantIdOrThrow(),
      contractId,
      dto.down_payment_target,
    );
  }

  @Get()
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async list(@Param('contractId') contractId: string) {
    return this.downpaymentPaymentsService.getDownpaymentPayments(
      this.getTenantIdOrThrow(),
      contractId,
    );
  }

  @Get('stats')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async stats(@Param('contractId') contractId: string) {
    return this.downpaymentPaymentsService.getDownpaymentPaymentStats(
      this.getTenantIdOrThrow(),
      contractId,
    );
  }

  @Post(':paymentId/pay')
  @RequirePermissions({ entityType: 'Contract', action: 'Update' })
  async pay(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
    @Body() dto: RecordPartialPaymentDto,
  ) {
    return this.downpaymentPaymentsService.recordDownpaymentPayment(
      this.getTenantIdOrThrow(),
      contractId,
      paymentId,
      dto.amount,
      dto.payment_date,
      dto.payment_method,
      dto.reference_number,
      dto.notes,
    );
  }

  @Get(':paymentId/receipt.pdf')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async downloadReceipt(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
    @Res() res: any,
  ) {
    const { buffer, filename } = await this.paymentReceiptService.pdf(
      this.getTenantIdOrThrow(),
      contractId,
      paymentId,
      'downpayment',
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', attachmentDisposition(filename));
    res.send(buffer);
  }

  @Get(':paymentId/receipt/compose')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  composeReceipt(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
  ) {
    return this.paymentReceiptService.compose(
      this.getTenantIdOrThrow(),
      contractId,
      paymentId,
      '',
      'downpayment',
    );
  }

  @Post(':paymentId/receipt/send')
  @RequirePermissions({ entityType: 'Contract', action: 'Update' })
  sendReceipt(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
    @Body() body: { to_email?: string; cc?: string[]; extra_message?: string },
  ) {
    return this.paymentReceiptService.send(
      this.getTenantIdOrThrow(),
      contractId,
      paymentId,
      body,
      'downpayment',
    );
  }

  @Get(':paymentId/receipt/whatsapp/compose')
  @RequirePermissions(
    { entityType: 'Contract', action: 'Read' },
    { entityType: WHATSAPP_ENTITY_CODE, action: 'Create' },
  )
  composeReceiptWhatsapp(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
  ) {
    return this.paymentReceiptWhatsappService.compose(
      this.getTenantIdOrThrow(),
      contractId,
      paymentId,
      'downpayment',
    );
  }

  @Post(':paymentId/receipt/whatsapp')
  @HttpCode(202)
  @RequirePermissions(
    { entityType: 'Contract', action: 'Update' },
    { entityType: WHATSAPP_ENTITY_CODE, action: 'Create' },
  )
  sendReceiptWhatsapp(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
    @Body() dto: SendPaymentReceiptWhatsappDto,
  ) {
    return this.paymentReceiptWhatsappService.send(
      this.getTenantIdOrThrow(),
      this.getUserIdOrThrow(),
      contractId,
      paymentId,
      dto ?? {},
      'downpayment',
    );
  }

  @Put(':paymentId')
  @RequirePermissions({ entityType: 'Contract', action: 'Update' })
  async update(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
    @Body() dto: UpdateDownpaymentPaymentDto,
  ) {
    return this.downpaymentPaymentsService.updateDownpaymentPayment(
      this.getTenantIdOrThrow(),
      contractId,
      paymentId,
      dto,
    );
  }

  @Post(':paymentId/cancel')
  @RequirePermissions({ entityType: 'Contract', action: 'Update' })
  async cancel(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
  ) {
    return this.downpaymentPaymentsService.cancelDownpaymentPayment(
      this.getTenantIdOrThrow(),
      contractId,
      paymentId,
    );
  }

  @Post(':paymentId/reset')
  @RequirePermissions({ entityType: 'Contract', action: 'Update' })
  async reset(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
  ) {
    return this.downpaymentPaymentsService.resetDownpaymentPayment(
      this.getTenantIdOrThrow(),
      contractId,
      paymentId,
    );
  }

  @Delete(':paymentId')
  @RequirePermissions({ entityType: 'Contract', action: 'Delete' })
  async delete(
    @Param('contractId') contractId: string,
    @Param('paymentId') paymentId: string,
  ) {
    await this.downpaymentPaymentsService.deleteDownpaymentPayment(
      this.getTenantIdOrThrow(),
      contractId,
      paymentId,
    );
    return { message: 'Down payment deleted successfully' };
  }

  @Post('mark-overdue')
  @RequirePermissions({ entityType: 'Contract', action: 'Update' })
  async markOverdue(@Param('contractId') contractId: string) {
    const updatedCount =
      await this.downpaymentPaymentsService.markOverdueDownpaymentPayments(
        this.getTenantIdOrThrow(),
        contractId,
      );
    return {
      message: `Marked ${updatedCount} downpayment payments as overdue`,
      updated_count: updatedCount,
    };
  }

  private getUserIdOrThrow(): string {
    const userId = this.tenantContext.getCurrentUserId();
    if (!userId) {
      throw new Error('Se requiere el contexto de la organización');
    }
    return userId;
  }

  private getTenantIdOrThrow(): string {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    return tenantId;
  }
}
