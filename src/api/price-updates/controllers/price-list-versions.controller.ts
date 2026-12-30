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
  AddVersionProductDto,
  ApplyMarginsDto,
  CreatePriceListVersionDto,
  ExportPriceListDto,
  PublishPriceListVersionDto,
  QueryPriceListVersionsDto,
  QueryVersionProductsDto,
  QueryVersionSheetDto,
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
  @ApiOperation({ summary: 'Versiones de listas de precio y listas activas' })
  list(@Query() query: QueryPriceListVersionsDto, @Req() req: AuthRequest) {
    return this.versions.list(req.user.tenant_id, query);
  }

  @Post()
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({
    summary: 'Crear borrador',
    description: 'Trae solo los productos con precio en las listas elegidas. Una lista no puede estar en dos borradores.',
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
  @ApiOperation({ summary: 'Nombre, notas y vigencia (borrador)' })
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
    description: 'Agrega una lista activa que no esté en otro borrador, o crea una nueva con nombre y margen.',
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

  @Delete(':id/lists/:listId')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({ summary: 'Quitar una lista del borrador (se pierde lo capturado en ella)' })
  removeList(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('listId', ParseUUIDPipe) listId: string,
    @Req() req: AuthRequest,
  ) {
    return this.versions.removeList(req.user.tenant_id, id, listId);
  }

  @Get(':id/product-options')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({ summary: 'Buscar productos que no están en el borrador' })
  productOptions(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: QueryVersionProductsDto,
    @Req() req: AuthRequest,
  ) {
    return this.versions.productOptions(req.user.tenant_id, id, query.search);
  }

  @Post(':id/products')
  @RequirePermission(ENTITY, 'Update')
  @ApiOperation({ summary: 'Agregar al borrador un producto sin precio en sus listas' })
  addProduct(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AddVersionProductDto, @Req() req: AuthRequest) {
    return this.versions.addProduct(req.user.tenant_id, id, dto.product_id);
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
    description:
      'Escribe los precios cambiados en las listas en uso. Reemplaza a las versiones con todas sus listas ya cubiertas. Con fecha y hora futuras queda programado y se publica solo.',
  })
  publish(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PublishPriceListVersionDto,
    @Req() req: AuthRequest,
  ) {
    return this.versions.publish(req.user.tenant_id, id, req.user.id ?? null, dto);
  }

  @Delete(':id/schedule')
  @RequirePermission(ENTITY, 'Publish')
  @ApiOperation({ summary: 'Quitar la programación: vuelve a ser un borrador editable' })
  unschedule(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    return this.versions.unschedule(req.user.tenant_id, id);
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
}
