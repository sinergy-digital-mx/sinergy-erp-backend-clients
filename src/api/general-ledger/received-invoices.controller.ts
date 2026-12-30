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
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import {
  DismissReceivedDto,
  FiscalQueryDto,
  PeriodDto,
  ReceivedUuidsDto,
  SatConnectionDto,
  SatConnectionOptionsDto,
  SaveExpensesDto,
} from './dto/general-ledger.dto';
import { ReceivedInvoicesService } from './services/received-invoices.service';
import { SatSyncService } from './services/sat-sync.service';

const Can = (action: 'Read' | 'Create' | 'Configure') => RequirePermissions({ entityType: 'general_ledger', action });

type CredentialFiles = { certificate?: Array<{ buffer: Buffer }>; private_key?: Array<{ buffer: Buffer }> };

/** Facturas que los proveedores emitieron a la empresa, bajadas del SAT con su e.firma. */
@ApiTags('General ledger')
@Controller('tenant/general-ledger/received')
@UseGuards(JwtAuthGuard, PermissionGuard)
@ApiBearerAuth()
export class ReceivedInvoicesController {
  constructor(
    private readonly received: ReceivedInvoicesService,
    private readonly sync: SatSyncService,
  ) {}

  @Get()
  @Can('Read')
  @ApiOperation({ summary: 'Comprobantes recibidos del mes y estado de la conexión con el SAT' })
  async list(@Req() req: any, @Query() query: PeriodDto) {
    const [connection, invoices] = await Promise.all([
      this.sync.view(req.user.tenant_id, query.fiscal_configuration_id),
      this.received.list(req.user.tenant_id, query.fiscal_configuration_id, query.period),
    ]);
    return { connection, invoices };
  }

  @Get('summary')
  @Can('Read')
  @ApiOperation({ summary: 'Emitidas y recibidas del mes por tipo, con sus totales' })
  summary(@Req() req: any, @Query() query: PeriodDto) {
    return this.received.summary(req.user.tenant_id, query.fiscal_configuration_id, query.period);
  }

  @Post('connection')
  @Can('Configure')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'certificate', maxCount: 1 },
        { name: 'private_key', maxCount: 1 },
      ],
      { limits: { fileSize: 32 * 1024 } },
    ),
  )
  @ApiOperation({ summary: 'Conectar con el SAT usando la e.firma. La llave y la contraseña se guardan cifradas' })
  connect(@Req() req: any, @Body() dto: SatConnectionDto, @UploadedFiles() files: CredentialFiles) {
    if (!files) throw new BadRequestException('Elige el archivo .cer y el archivo .key');
    return this.sync.connect(req.user.tenant_id, req.user.user_id, dto, {
      certificate: files.certificate?.[0]?.buffer,
      private_key: files.private_key?.[0]?.buffer,
    });
  }

  @Put('connection')
  @Can('Configure')
  @HttpCode(204)
  options(@Req() req: any, @Body() dto: SatConnectionOptionsDto): Promise<void> {
    return this.sync.setOptions(req.user.tenant_id, dto.fiscal_configuration_id, dto.auto_draft);
  }

  @Delete('connection')
  @Can('Configure')
  @HttpCode(204)
  @ApiOperation({ summary: 'Borrar la e.firma guardada. Las facturas ya bajadas se quedan' })
  disconnect(@Req() req: any, @Query() query: FiscalQueryDto): Promise<void> {
    return this.sync.disconnect(req.user.tenant_id, query.fiscal_configuration_id);
  }

  @Post('sync')
  @Can('Create')
  @HttpCode(200)
  @ApiOperation({ summary: 'Buscar ahora en el SAT y reintentar lo que falló' })
  syncNow(@Req() req: any, @Body() dto: FiscalQueryDto) {
    return this.sync.syncNow(req.user.tenant_id, dto.fiscal_configuration_id);
  }

  @Post('preview')
  @Can('Create')
  @HttpCode(200)
  @ApiOperation({ summary: 'Proponer cuenta y fecha de pago para registrar facturas como gasto. No guarda nada' })
  preview(@Req() req: any, @Body() dto: ReceivedUuidsDto) {
    return this.received.preview(req.user.tenant_id, dto.fiscal_configuration_id, dto.uuids);
  }

  @Post('expenses')
  @Can('Create')
  @ApiOperation({ summary: 'Crear un borrador por cada factura elegida' })
  save(@Req() req: any, @Body() dto: SaveExpensesDto) {
    return this.received.save(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.items);
  }

  @Post('dismiss')
  @Can('Create')
  @HttpCode(204)
  dismiss(@Req() req: any, @Body() dto: DismissReceivedDto): Promise<void> {
    return this.received.dismiss(req.user.tenant_id, dto.fiscal_configuration_id, dto.uuids, dto.dismissed);
  }

  @Get(':uuid/xml')
  @Can('Read')
  async xml(
    @Req() req: any,
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Query() query: FiscalQueryDto,
    @Res() res: any,
  ): Promise<void> {
    const file = await this.received.xml(req.user.tenant_id, query.fiscal_configuration_id, uuid);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.content);
  }
}
