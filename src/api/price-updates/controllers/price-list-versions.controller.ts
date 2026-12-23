import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import {
  RequireAnyPermissions,
  RequirePermission,
} from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import {
  AddVersionListDto,
  ApplyMarginsDto,
  CreatePriceListVersionDto,
  ExportPriceListDto,
  PublishPriceListVersionDto,
  QueryPriceListVersionsDto,
  QueryRecipientsDto,
  QueryVersionSheetDto,
  SendPriceListDto,
  UpdatePriceListVersionDto,
  UpdateVersionListDto,
  UpdateVersionRowDto,
} from '../dto/price-list-version.dto';
import { PRICE_UPDATE_ENTITY_CODE as ENTITY } from '../price-updates.constants';
import { PriceListExportService } from '../services/price-list-export.service';
import { PriceListSendService } from '../services/price-list-send.service';
import { PriceListVersionsService } from '../services/price-list-versions.service';

type AuthRequest = { user: { tenant_id: string; id?: string } };

const READ = [
  { entityType: ENTITY, action: 'Read' },
  { entityType: ENTITY, action: 'ViewMenu' },
];

@ApiTags('Actualización de precio · versiones')
@ApiBearerAuth()
@Controller('tenant/price-updates/versions')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class PriceListVersionsController {
  constructor(
    private readonly versions: PriceListVersionsService,
    private readonly exporter: PriceListExportService,
    private readonly sender: PriceListSendService,
  ) {}

  @Get()
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Versiones de listas de precio (la vigente y el borrador marcados)' })
  list(@Query() query: QueryPriceListVersionsDto, @Req() req: AuthRequest) {
    return this.versions.list(req.user.tenant_id, query);
  }

  @Post()
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({
    summary: 'Crear borrador',
    description: 'Copia los precios en uso de todas las listas activas y toma la foto de costos (C1, C2, PC).',
  })
  create(@Body() dto: CreatePriceListVersionDto, @Req() req: AuthRequest) {
    return this.versions.createDraft(req.user.tenant_id, req.user.id ?? null, dto);
  }

  @Get(':id')
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Detalle: listas incluidas, editables y conteos' })
  detail(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    return this.versions.detail(req.user.tenant_id, id);
  }

  @Patch(':id')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({ summary: 'Nombre, notas, vigencia y listas que se modifican (borrador)' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePriceListVersionDto,
    @Req() req: AuthRequest,
  ) {
    return this.versions.update(req.user.tenant_id, id, dto);
  }

  @Delete(':id')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({ summary: 'Descartar borrador' })
  discard(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    return this.versions.discard(req.user.tenant_id, id);
  }

  @Get(':id/sheet')
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Hoja de la versión: costos y precios por lista y unidad' })
  sheet(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: QueryVersionSheetDto,
    @Req() req: AuthRequest,
  ) {
    return this.versions.sheet(req.user.tenant_id, id, query);
  }

  @Patch(':id/products/:productId')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({
    summary: 'Guardar costo o precios de un producto en el borrador',
    description: 'Si cambia el costo base se recalculan las listas editables con margen; los precios enviados se respetan.',
  })
  updateRow(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateVersionRowDto,
    @Req() req: AuthRequest,
  ) {
    return this.versions.updateRow(req.user.tenant_id, id, productId, dto);
  }

  @Get(':id/products/:productId/history')
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Versiones del costo de compra de un producto y sus precios en las listas publicadas' })
  productHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Req() req: AuthRequest,
  ) {
    return this.versions.productHistory(req.user.tenant_id, id, productId);
  }

  @Post(':id/products/:productId/pull-cost')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({
    summary: 'Traer al borrador el último costo de compra de un producto',
    description: 'Recalcula sus precios y los de los productos que salen de él. Solo en borrador.',
  })
  pullCost(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Req() req: AuthRequest,
  ) {
    return this.versions.pullCost(req.user.tenant_id, id, productId);
  }

  @Post(':id/lists')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({
    summary: 'Agregar lista al borrador',
    description: 'Agrega una lista activa que no esté en la versión, o crea una nueva con nombre y margen.',
  })
  addList(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddVersionListDto,
    @Req() req: AuthRequest,
  ) {
    return this.versions.addList(req.user.tenant_id, id, dto);
  }

  @Patch(':id/lists/:listId')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({ summary: 'Cambiar nombre o margen de una lista del borrador' })
  updateList(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('listId', ParseUUIDPipe) listId: string,
    @Body() dto: UpdateVersionListDto,
    @Req() req: AuthRequest,
  ) {
    return this.versions.updateList(req.user.tenant_id, id, listId, dto);
  }

  @Post(':id/apply-margins')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({ summary: 'Recalcular con margen todo el borrador' })
  applyMargins(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApplyMarginsDto,
    @Req() req: AuthRequest,
  ) {
    return this.versions.applyMargins(req.user.tenant_id, id, dto);
  }

  @Post(':id/refresh')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({ summary: 'Traer al borrador todos los costos de compra y agregar productos nuevos' })
  refresh(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    return this.versions.refresh(req.user.tenant_id, id);
  }

  @Post(':id/publish')
  @RequirePermission(ENTITY, 'Publish')
  @ApiOperation({
    summary: 'Publicar',
    description: 'Escribe los precios cambiados en las listas en uso y reemplaza a la versión vigente.',
  })
  publish(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PublishPriceListVersionDto,
    @Req() req: AuthRequest,
  ) {
    return this.versions.publish(req.user.tenant_id, id, req.user.id ?? null, dto);
  }

  @Get(':id/export')
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Descargar una lista en PDF o Excel' })
  async export(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExportPriceListDto,
    @Req() req: AuthRequest,
    @Res() res: any,
  ) {
    const file = await this.exporter.build(req.user.tenant_id, id, query.list_id, query.format);
    const record = await this.versions.findVersion(req.user.tenant_id, id);
    if (record.status !== 'draft') {
      await this.sender.logDownload(req.user.tenant_id, id, query.list_id, query.format, req.user.id ?? null);
    }
    const encoded = encodeURIComponent(file.filename);
    res.setHeader('Content-Type', file.mime);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"; filename*=UTF-8''${encoded}`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    res.end(file.buffer);
  }

  @Get(':id/recipients')
  @RequirePermission(ENTITY, 'Send')
  @ApiOperation({ summary: 'Clientes con la lista asignada y búsqueda de otros clientes' })
  recipients(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: QueryRecipientsDto,
    @Req() req: AuthRequest,
  ) {
    return this.sender.recipients(req.user.tenant_id, id, query);
  }

  @Post(':id/send')
  @RequirePermission(ENTITY, 'Send')
  @ApiOperation({ summary: 'Enviar una lista por correo (un correo por destinatario)' })
  send(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SendPriceListDto, @Req() req: AuthRequest) {
    return this.sender.send(req.user.tenant_id, id, req.user.id ?? null, dto);
  }

  @Get(':id/sends')
  @RequireAnyPermissions(...READ)
  @ApiOperation({ summary: 'Bitácora de descargas y envíos' })
  sends(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    return this.sender.logs(req.user.tenant_id, id);
  }
}
