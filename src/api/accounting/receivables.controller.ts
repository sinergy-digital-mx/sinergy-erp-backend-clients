import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import {
  AssignCollectionAgentDto,
  CreateReceivablePaymentDto,
  DownloadComplementsDto,
  ExportReceivablesDto,
  QueryComplementsDto,
  QueryPaymentApplicationDto,
  QueryReceivablePaymentsDto,
  QueryReceivablesDto,
  QueryStatementDto,
  SaveBankAccountDto,
} from './dto/receivables.dto';
import { PaymentApplicationService } from './services/payment-application.service';
import { PaymentComplementsService } from './services/payment-complements.service';
import { ReceivablePaymentService } from './services/receivable-payment.service';
import { ReceivablesExportService } from './services/receivables-export.service';
import { ReceivablesService } from './services/receivables.service';

const READ = { entityType: 'Accounting', action: 'ViewCollections' };
/** Los CEP son CFDI: además de cobranza piden el permiso de ver facturas electrónicas. */
const READ_CFDI = { entityType: 'electronic_invoices', action: 'Read' };
const MANAGE = { entityType: 'Accounting', action: 'ManageReceivables' };
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

@ApiTags('Receivables')
@ApiBearerAuth()
@Controller('tenant/receivables')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class ReceivablesController {
  constructor(
    private readonly receivables: ReceivablesService,
    private readonly exports: ReceivablesExportService,
    private readonly payments: ReceivablePaymentService,
    private readonly applications: PaymentApplicationService,
    private readonly complements: PaymentComplementsService,
  ) {}

  @Get()
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Antigüedad de saldos por razón social, con sus sucursales' })
  async aging(@Query() query: QueryReceivablesDto, @Req() req: any) {
    const { documents: _documents, parties: _parties, ...report } = await this.receivables.aging(req.user.tenant_id, query);
    return report;
  }

  @Get('export/excel')
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Antigüedad de saldos y pronóstico de cobranza en Excel' })
  async agingExcel(@Query() query: ExportReceivablesDto, @Req() req: any, @Res() res: any): Promise<void> {
    this.send(res, await this.exports.agingExcel(req.user.tenant_id, query), XLSX);
  }

  @Get('statement')
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Estado de cuenta de un cliente o de toda su razón social' })
  statement(@Query() query: QueryStatementDto, @Req() req: any) {
    if (!query.customer_id) throw new BadRequestException('Elige un cliente.');
    return this.receivables.statement(req.user.tenant_id, query);
  }

  @Get('statement/export/excel')
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Estado de cuenta en Excel; sin cliente salen todos' })
  async statementExcel(@Query() query: QueryStatementDto, @Req() req: any, @Res() res: any): Promise<void> {
    this.send(res, await this.exports.statementExcel(req.user.tenant_id, query), XLSX);
  }

  @Get('statement/export/pdf')
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Estado de cuenta en PDF' })
  async statementPdf(@Query() query: QueryStatementDto, @Req() req: any, @Res() res: any): Promise<void> {
    this.send(res, await this.exports.statementPdf(req.user.tenant_id, query), 'application/pdf');
  }

  @Get('application')
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Aplicar pagos: razones sociales con facturas o remisiones abiertas' })
  applicationCompanies(@Query() query: QueryPaymentApplicationDto, @Req() req: any) {
    return this.applications.companies(req.user.tenant_id, query);
  }

  @Get('application/:customerId')
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Facturas y remisiones abiertas de toda la razón social' })
  applicationDocuments(
    @Param('customerId', ParseIntPipe) customerId: number,
    @Query() query: QueryPaymentApplicationDto,
    @Req() req: any,
  ) {
    return this.applications.documents(req.user.tenant_id, customerId, query);
  }

  @Get('payments')
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Pagos recibidos en un periodo' })
  listPayments(@Query() query: QueryReceivablePaymentsDto, @Req() req: any) {
    return this.receivables.payments(req.user.tenant_id, query);
  }

  @Post('payments')
  @RequirePermissions(MANAGE)
  @ApiOperation({ summary: 'Registrar un pago para una o varias ventas del cliente' })
  createPayment(@Body() dto: CreateReceivablePaymentDto, @Req() req: any) {
    return this.payments.create(req.user.tenant_id, req.user.id, dto);
  }

  @Get('complements')
  @RequirePermissions(READ, READ_CFDI)
  @ApiOperation({ summary: 'Complementos de pago (CEP) emitidos en un periodo, sin importar dónde se timbraron' })
  listComplements(@Query() query: QueryComplementsDto, @Req() req: any) {
    return this.complements.list(req.user.tenant_id, query);
  }

  @Post('complements/download')
  @HttpCode(200)
  @RequirePermissions(READ, READ_CFDI)
  @ApiOperation({ summary: 'Descargar complementos: ZIP con PDF y XML, o la relación en Excel' })
  async downloadComplements(@Body() dto: DownloadComplementsDto, @Req() req: any, @Res() res: any): Promise<void> {
    const file = await this.complements.download(req.user.tenant_id, dto);
    this.send(res, file, file.type);
  }

  @Post('agents/assign')
  @RequirePermissions(MANAGE)
  @ApiOperation({ summary: 'Poner o quitar el agente de cobranza de varios clientes' })
  assignAgent(@Body() dto: AssignCollectionAgentDto, @Req() req: any) {
    return this.receivables.assignAgent(req.user.tenant_id, dto);
  }

  @Get('agents/excel')
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Lista de clientes para llenar su agente de cobranza' })
  async agentsExcel(@Req() req: any, @Res() res: any): Promise<void> {
    this.send(res, { buffer: await this.exports.agentsExcel(req.user.tenant_id), filename: 'agentes-de-cobranza.xlsx' }, XLSX);
  }

  @Post('agents/import')
  @RequirePermissions(MANAGE)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Subir la lista de clientes con su agente de cobranza' })
  importAgents(@UploadedFile() file: { buffer?: Buffer } | undefined, @Req() req: any) {
    if (!file?.buffer) throw new BadRequestException('Sube el Excel de agentes.');
    return this.exports.importAgents(req.user.tenant_id, file.buffer);
  }

  @Get('bank-accounts')
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Cuentas donde depositan los clientes' })
  bankAccounts(@Req() req: any) {
    return this.receivables.bankAccounts(req.user.tenant_id);
  }

  @Post('bank-accounts')
  @RequirePermissions(MANAGE)
  createBankAccount(@Body() dto: SaveBankAccountDto, @Req() req: any) {
    return this.receivables.saveBankAccount(req.user.tenant_id, dto);
  }

  @Patch('bank-accounts/:id')
  @RequirePermissions(MANAGE)
  updateBankAccount(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveBankAccountDto, @Req() req: any) {
    return this.receivables.saveBankAccount(req.user.tenant_id, dto, id);
  }

  private send(res: any, file: { buffer: Buffer; filename: string }, type: string): void {
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
  }
}
