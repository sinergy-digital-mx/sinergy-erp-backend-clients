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
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { callerFrom, parseHistory } from '../../ai/utils/agent-input.util';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequireAnyPermissions, RequirePermission } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import {
  ExportCurrentListDto,
  FormatTurnDto,
  PreviewFormatDto,
  QueryFormatDto,
  QueryRecipientsDto,
  RenderFormatDto,
  SaveFormatDto,
  SendPriceListDto,
} from '../dto/price-list-version.dto';
import { PRICE_UPDATE_ENTITY_CODE as ENTITY } from '../price-updates.constants';
import type { PriceListFile } from '../services/price-list-export.service';
import { PriceListFormatService } from '../services/price-list-format.service';
import { PriceListSendService } from '../services/price-list-send.service';
import { sendSlowJson } from '../utils/slow-response.util';

type AuthRequest = { user: { tenant_id: string; id?: string } };

const READ = [
  { entityType: ENTITY, action: 'Read' },
  { entityType: ENTITY, action: 'ViewMenu' },
  { entityType: ENTITY, action: 'Send' },
];
const FILE_LIMIT = { limits: { fileSize: 10 * 1024 * 1024 } };

/** Envío de listas con los precios en uso y el formato de cada una. No depende de borradores. */
@ApiTags('Actualización de precio · envío de listas')
@ApiBearerAuth()
@Controller('tenant/price-updates/lists')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class PriceListFilesController {
  constructor(
    private readonly sender: PriceListSendService,
    private readonly formats: PriceListFormatService,
  ) {}

  @Get()
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Listas activas con sus productos, clientes, último envío y formato' })
  overview(@Req() req: AuthRequest) {
    return this.sender.overview(req.user.tenant_id);
  }

  @Get('sends')
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Bitácora de descargas y envíos (últimos 200)' })
  sends(@Req() req: AuthRequest) {
    return this.sender.logs(req.user.tenant_id);
  }

  @Get(':listId/export')
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Descargar la lista en uso en PDF o Excel' })
  async export(
    @Param('listId', ParseUUIDPipe) listId: string,
    @Query() query: ExportCurrentListDto,
    @Req() req: AuthRequest,
    @Res() res: any,
  ) {
    const { tenant_id, id } = req.user;
    sendFile(res, await this.sender.download(tenant_id, listId, query.format, query.customer_id ?? null, id ?? null));
  }

  @Get(':listId/recipients')
  @RequirePermission(ENTITY, 'Send')
  @ApiOperation({ summary: 'Clientes con la lista asignada y búsqueda de otros clientes' })
  recipients(
    @Param('listId', ParseUUIDPipe) listId: string,
    @Query() query: QueryRecipientsDto,
    @Req() req: AuthRequest,
  ) {
    return this.sender.recipients(req.user.tenant_id, listId, query);
  }

  @Post(':listId/send')
  @RequirePermission(ENTITY, 'Send')
  @ApiOperation({ summary: 'Enviar la lista en uso por correo (un correo por destinatario, con su formato)' })
  send(@Param('listId', ParseUUIDPipe) listId: string, @Body() dto: SendPriceListDto, @Req() req: AuthRequest) {
    return this.sender.send(req.user.tenant_id, listId, req.user.id ?? null, dto);
  }

  @Get(':listId/formats')
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Formatos guardados: el general de la lista y los de cada cliente' })
  listFormats(@Param('listId', ParseUUIDPipe) listId: string, @Req() req: AuthRequest) {
    return this.formats.list(req.user.tenant_id, listId);
  }

  @Post(':listId/formats/turn')
  @HttpCode(200)
  @RequirePermission(ENTITY, 'Send')
  @UseInterceptors(FilesInterceptor('files', 3, FILE_LIMIT))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Pedirle a la IA un formato, con o sin archivo de ejemplo. No guarda nada' })
  turn(
    @Param('listId', ParseUUIDPipe) listId: string,
    @Req() req: any,
    @Body() dto: FormatTurnDto,
    @UploadedFiles() files: Express.Multer.File[],
    @Res() res: any,
  ): Promise<void> {
    const work = this.formats.turn(callerFrom(req.user), listId, {
      message: dto.message ?? '',
      history: parseHistory(dto.history),
      layout: dto.layout ? parseLayout(dto.layout) : null,
      customerId: dto.customer_id ?? null,
      files: files ?? [],
    });
    return sendSlowJson(res, work);
  }

  @Post(':listId/formats/preview')
  @HttpCode(200)
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Vista previa de un formato con los precios en uso' })
  preview(@Param('listId', ParseUUIDPipe) listId: string, @Body() dto: PreviewFormatDto, @Req() req: AuthRequest) {
    return this.formats.preview(req.user.tenant_id, listId, dto.layout ?? null, dto.customer_id ?? null);
  }

  @Post(':listId/formats/render')
  @HttpCode(200)
  @RequirePermission(ENTITY, 'Send')
  @ApiOperation({ summary: 'Archivo de prueba con un formato sin guardar' })
  async render(
    @Param('listId', ParseUUIDPipe) listId: string,
    @Body() dto: RenderFormatDto,
    @Req() req: AuthRequest,
    @Res() res: any,
  ) {
    sendFile(res, await this.formats.render(req.user.tenant_id, listId, dto.layout, dto.format, dto.customer_id ?? null));
  }

  @Put(':listId/formats')
  @RequirePermission(ENTITY, 'Send')
  @UseInterceptors(FileInterceptor('sample', FILE_LIMIT))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Guardar el formato de la lista o de un cliente, con su ejemplo' })
  save(
    @Param('listId', ParseUUIDPipe) listId: string,
    @Req() req: any,
    @Body() dto: SaveFormatDto,
    @UploadedFile() sample?: Express.Multer.File,
  ) {
    return this.formats.save(callerFrom(req.user), listId, {
      layout: parseLayout(dto.layout),
      instructions: dto.instructions ?? '',
      customerId: dto.customer_id ?? null,
      sample: sample ?? null,
    });
  }

  @Delete(':listId/formats')
  @RequirePermission(ENTITY, 'Send')
  @ApiOperation({ summary: 'Quitar un formato y volver al normal' })
  remove(@Param('listId', ParseUUIDPipe) listId: string, @Query() query: QueryFormatDto, @Req() req: AuthRequest) {
    return this.formats.remove(req.user.tenant_id, listId, query.customer_id ?? null);
  }
}

function parseLayout(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    throw new BadRequestException('El formato no se pudo leer.');
  }
}

function sendFile(res: any, file: PriceListFile): void {
  res.setHeader('Content-Type', file.mime);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${file.filename}"; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
  );
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  res.end(file.buffer);
}
