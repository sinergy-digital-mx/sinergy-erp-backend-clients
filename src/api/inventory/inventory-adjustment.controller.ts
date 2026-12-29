import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import {
  ADJUSTMENT_EVIDENCE_MAX_BYTES,
  CreateInventoryAdjustmentDto,
  InventoryAdjustmentActionDto,
  InventoryAdjustmentBatchLookupDto,
  InventoryAdjustmentLineDto,
  InventoryAdjustmentProductLookupDto,
  InventoryAdjustmentSummaryQueryDto,
  QueryInventoryAdjustmentDto,
  RejectInventoryAdjustmentDto,
  UpdateInventoryAdjustmentDto,
} from './dto/inventory-adjustment.dto';
import { InventoryAdjustmentService } from './services/inventory-adjustment.service';

const ENTITY = 'InventoryAdjustment';

/**
 * Ajustes de inventario (AJI): entradas manuales y reclasificaciones.
 * Read: ver · Create: capturar/enviar/cancelar · Authorize: autorizar/rechazar.
 */
@Controller('tenant/inventory/adjustments')
@ApiTags('Inventory Adjustments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
export class InventoryAdjustmentController {
  constructor(private readonly adjustments: InventoryAdjustmentService) {}

  @Get()
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Listar ajustes de inventario' })
  findAll(@Query() filters: QueryInventoryAdjustmentDto, @Req() req: any) {
    return this.adjustments.findAll(req.user.tenant_id, filters);
  }

  @Get('summary')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Resumen mensual de ajustes autorizados (valor que entra por tipo)' })
  summary(@Query() filters: InventoryAdjustmentSummaryQueryDto, @Req() req: any) {
    return this.adjustments.monthlySummary(req.user.tenant_id, filters);
  }

  @Get('lookup/products')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Buscar productos (aunque no tengan lotes) con sus unidades' })
  lookupProducts(@Query() filters: InventoryAdjustmentProductLookupDto, @Req() req: any) {
    return this.adjustments.lookupProducts(req.user.tenant_id, filters);
  }

  @Get('lookup/source-batches')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Lotes con existencia del almacén para reclasificar' })
  lookupSourceBatches(@Query() filters: InventoryAdjustmentBatchLookupDto, @Req() req: any) {
    return this.adjustments.lookupSourceBatches(req.user.tenant_id, filters);
  }

  @Get(':id')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Detalle del ajuste con renglones' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.adjustments.findById(id, req.user.tenant_id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Crear ajuste en borrador' })
  create(@Body() dto: CreateInventoryAdjustmentDto, @Req() req: any) {
    return this.adjustments.create(dto, req.user.tenant_id, req.user.id);
  }

  @Patch(':id')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Editar notas (solo borrador)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateInventoryAdjustmentDto, @Req() req: any) {
    return this.adjustments.update(id, dto, req.user.tenant_id);
  }

  @Post(':id/lines')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Agregar renglón (reclasificación o entrada manual)' })
  addLine(@Param('id', ParseUUIDPipe) id: string, @Body() dto: InventoryAdjustmentLineDto, @Req() req: any) {
    return this.adjustments.addLine(id, dto, req.user.tenant_id);
  }

  @Patch(':id/lines/:lineId')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Editar renglón (solo borrador)' })
  updateLine(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('lineId', ParseUUIDPipe) lineId: string,
    @Body() dto: InventoryAdjustmentLineDto,
    @Req() req: any,
  ) {
    return this.adjustments.updateLine(id, lineId, dto, req.user.tenant_id);
  }

  @Delete(':id/lines/:lineId')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Quitar renglón (solo borrador)' })
  removeLine(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('lineId', ParseUUIDPipe) lineId: string,
    @Req() req: any,
  ) {
    return this.adjustments.removeLine(id, lineId, req.user.tenant_id);
  }

  @Post(':id/lines/:lineId/evidence')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: ADJUSTMENT_EVIDENCE_MAX_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Subir foto de evidencia (opcional, JPG/PNG/WEBP, 10 MB)' })
  uploadEvidence(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('lineId', ParseUUIDPipe) lineId: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
  ) {
    return this.adjustments.uploadEvidence(id, lineId, file, req.user.tenant_id);
  }

  @Delete(':id/lines/:lineId/evidence')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Quitar foto de evidencia' })
  removeEvidence(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('lineId', ParseUUIDPipe) lineId: string,
    @Req() req: any,
  ) {
    return this.adjustments.removeEvidence(id, lineId, req.user.tenant_id);
  }

  @Get(':id/lines/:lineId/evidence')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Liga temporal (15 min) a la foto de evidencia' })
  evidenceUrl(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('lineId', ParseUUIDPipe) lineId: string,
    @Req() req: any,
  ) {
    return this.adjustments.evidenceUrl(id, lineId, req.user.tenant_id);
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Enviar a autorización' })
  submit(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.adjustments.submit(id, req.user.tenant_id, req.user.id);
  }

  @Post(':id/authorize')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: ENTITY, action: 'Authorize' })
  @ApiOperation({ summary: 'Autorizar y aplicar (crea lotes y movimientos de kardex)' })
  authorize(@Param('id', ParseUUIDPipe) id: string, @Body() dto: InventoryAdjustmentActionDto, @Req() req: any) {
    return this.adjustments.authorize(id, dto, req.user.tenant_id, req.user.id);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: ENTITY, action: 'Authorize' })
  @ApiOperation({ summary: 'Rechazar: regresa a borrador con el motivo' })
  reject(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RejectInventoryAdjustmentDto, @Req() req: any) {
    return this.adjustments.reject(id, dto, req.user.tenant_id, req.user.id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Cancelar (no mueve existencia)' })
  cancel(@Param('id', ParseUUIDPipe) id: string, @Body() dto: InventoryAdjustmentActionDto, @Req() req: any) {
    return this.adjustments.cancel(id, dto, req.user.tenant_id, req.user.id);
  }
}
