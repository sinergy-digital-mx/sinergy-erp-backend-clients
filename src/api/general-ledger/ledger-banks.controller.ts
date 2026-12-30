import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { sendSlowJson } from '../price-updates/utils/slow-response.util';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import {
  BankEntriesDto,
  BankLedgerAccountDto,
  BankLinkDto,
  BankOptionsDto,
  BankPeriodDto,
  FiscalQueryDto,
  PayablesExportDto,
  PeriodDto,
  RefundZipDto,
} from './dto/general-ledger.dto';
import { LedgerBanksService } from './services/ledger-banks.service';
import { LedgerPayablesService } from './services/ledger-payables.service';
import { LedgerSupportService } from './services/ledger-support.service';

const Can = (action: 'Read' | 'Create' | 'Configure') => RequirePermissions({ entityType: 'general_ledger', action });
type Uploaded = { originalname: string; buffer: Buffer; mimetype?: string };
const EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Banco contra pólizas, lo que se debe a proveedores y la carpeta para pedir la devolución de IVA. */
@ApiTags('General ledger')
@Controller('tenant/general-ledger')
@UseGuards(JwtAuthGuard, PermissionGuard)
@ApiBearerAuth()
export class LedgerBanksController {
  constructor(
    private readonly banks: LedgerBanksService,
    private readonly payables: LedgerPayablesService,
    private readonly support: LedgerSupportService,
  ) {}

  @Get('banks')
  @Can('Read')
  accounts(@Req() req: any, @Query() query: FiscalQueryDto) {
    return this.banks.accounts(req.user.tenant_id, query.fiscal_configuration_id);
  }

  @Put('banks/:id/ledger-account')
  @Can('Configure')
  @HttpCode(204)
  @ApiOperation({ summary: 'Elegir la cuenta contable de un banco' })
  setLedgerAccount(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: BankLedgerAccountDto): Promise<void> {
    return this.banks.setLedgerAccount(req.user.tenant_id, dto.fiscal_configuration_id, id, dto.account_id ?? null);
  }

  @Get('banks/:id/movements')
  @Can('Read')
  @ApiOperation({ summary: 'Movimientos del mes con su póliza y pólizas que no aparecen en el banco' })
  movements(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Query() query: BankPeriodDto) {
    return this.banks.movements(req.user.tenant_id, query.fiscal_configuration_id, id, query.period);
  }

  @Get('banks/:id/movements/export/excel')
  @Can('Read')
  async exportMovements(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BankPeriodDto,
    @Res() res: any,
  ): Promise<void> {
    send(res, EXCEL, await this.banks.exportExcel(req.user.tenant_id, query.fiscal_configuration_id, id, query.period));
  }

  @Post('banks/:id/statement')
  @Can('Create')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 15 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Subir el Excel, CSV o PDF del banco. Lo que ya estaba no se repite' })
  statement(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FiscalQueryDto,
    @UploadedFile() file: Uploaded | undefined,
    @Res() res: any,
  ): Promise<void> {
    if (!file) throw new BadRequestException('Elige el archivo del banco');
    return sendSlowJson(
      res,
      this.banks.importStatement(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, id, file),
    );
  }

  @Delete('banks/imports/:importId')
  @Can('Create')
  @ApiOperation({ summary: 'Quitar lo que trajo un archivo del banco. No toca las pólizas' })
  removeImport(@Req() req: any, @Param('importId', ParseUUIDPipe) importId: string, @Query() query: FiscalQueryDto) {
    return this.banks.removeImport(req.user.tenant_id, query.fiscal_configuration_id, importId);
  }

  @Get('bank-movements/:id/options')
  @Can('Read')
  @ApiOperation({ summary: 'Pólizas a las que podría corresponder un movimiento' })
  options(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Query() query: BankOptionsDto) {
    return this.banks.options(req.user.tenant_id, query.fiscal_configuration_id, id, query.search);
  }

  @Put('bank-movements/:id/entry')
  @Can('Create')
  @HttpCode(204)
  link(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: BankLinkDto): Promise<void> {
    return this.banks.link(req.user.tenant_id, dto.fiscal_configuration_id, id, dto.entry_id ?? null);
  }

  @Post('bank-movements/entries')
  @Can('Create')
  @ApiOperation({ summary: 'Crear un borrador por movimiento contra la cuenta elegida' })
  createEntries(@Req() req: any, @Body() dto: BankEntriesDto) {
    return this.banks.createEntries(
      req.user.tenant_id,
      req.user.user_id,
      dto.fiscal_configuration_id,
      dto.ids,
      dto.account_id,
      dto.concept,
    );
  }

  @Get('payables')
  @Can('Read')
  @ApiOperation({ summary: 'Lo que se debe por proveedor, con vencimientos y saldo contable' })
  payablesList(@Req() req: any, @Query() query: FiscalQueryDto) {
    return this.payables.list(req.user.tenant_id, query.fiscal_configuration_id);
  }

  @Get('payables/export/excel')
  @Can('Read')
  async exportPayables(@Req() req: any, @Query() query: PayablesExportDto, @Res() res: any): Promise<void> {
    send(res, EXCEL, await this.payables.exportExcel(req.user.tenant_id, query.fiscal_configuration_id, query.vendor));
  }

  @Get('vat-refund')
  @Can('Read')
  @ApiOperation({ summary: 'Pagos del mes con IVA y qué papel le falta a cada uno' })
  refund(@Req() req: any, @Query() query: PeriodDto) {
    return this.support.refund(req.user.tenant_id, query.fiscal_configuration_id, query.period);
  }

  @Post('vat-refund/files')
  @Can('Create')
  @HttpCode(200)
  @UseInterceptors(FilesInterceptor('files', 60, { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Subir juntos XML y comprobantes del banco; cada uno se acomoda en su pago' })
  receive(@Req() req: any, @Body() dto: PeriodDto, @UploadedFiles() files: Uploaded[], @Res() res: any): Promise<void> {
    return sendSlowJson(
      res,
      this.support
        .receive(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.period, files)
        .then((results) => ({ results })),
    );
  }

  @Post('vat-refund/zip')
  @Can('Read')
  @HttpCode(200)
  @ApiOperation({ summary: 'ZIP con una carpeta por pago: póliza, factura, complemento y comprobante' })
  async zip(@Req() req: any, @Body() dto: RefundZipDto, @Res() res: any): Promise<void> {
    send(
      res,
      'application/zip',
      await this.support.zip(req.user.tenant_id, dto.fiscal_configuration_id, dto.period, dto.ids ?? []),
    );
  }

  @Get('entries/:id/files')
  @Can('Read')
  files(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.support.entryFiles(req.user.tenant_id, id);
  }

  @Post('entries/:id/files')
  @Can('Create')
  @UseInterceptors(FilesInterceptor('files', 10, { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Agregar comprobantes de pago a una póliza' })
  addFiles(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @UploadedFiles() files: Uploaded[]) {
    return this.support.addFiles(req.user.tenant_id, req.user.user_id, id, files);
  }

  @Get('entry-files/:id')
  @Can('Read')
  async file(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Res() res: any): Promise<void> {
    const { buffer, file } = await this.support.download(req.user.tenant_id, id);
    send(res, file.mime_type, { buffer, filename: encodeURIComponent(file.file_name) });
  }

  @Delete('entry-files/:id')
  @Can('Create')
  @HttpCode(204)
  removeFile(@Req() req: any, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.support.removeFile(req.user.tenant_id, id);
  }
}

function send(res: any, type: string, file: { buffer: Buffer; filename: string }): void {
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
  res.send(file.buffer);
}
