import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermission } from '../rbac/decorators/require-permissions.decorator';
import { ImportMadereriaInventoryDto } from './dto/import-inventory.dto';
import { ResetOrganizationDto } from './dto/reset-organization.dto';
import { ENTITY_CODE } from './madereria-inventory-import.constants';
import { MadereriaInventoryImportService } from './madereria-inventory-import.service';
import { OrganizationResetService } from './organization-reset.service';

type AuthRequest = { user: { tenantId?: string; tenant_id?: string; id: string } };

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('tenant/madereria-inventory-import')
@ApiTags('Madereria Importacion Inventario')
@ApiBearerAuth()
export class MadereriaInventoryImportController {
  constructor(
    private readonly service: MadereriaInventoryImportService,
    private readonly organizationReset: OrganizationResetService,
  ) {}

  @Post()
  @RequirePermission(ENTITY_CODE, 'Create')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      'Iniciar importación de inventario (async). Devuelve job_id para consultar progreso.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: [
        'file',
        'fiscal_configuration_id',
        'billing_branch_id',
        'warehouse_id',
      ],
      properties: {
        file: { type: 'string', format: 'binary' },
        fiscal_configuration_id: { type: 'string', format: 'uuid' },
        billing_branch_id: { type: 'string', format: 'uuid' },
        warehouse_id: { type: 'string', format: 'uuid' },
        stock_mode: { type: 'string', enum: ['add', 'replace'] },
      },
    },
  })
  startImport(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: ImportMadereriaInventoryDto,
    @Req() req: { user: { tenantId?: string; tenant_id?: string; id: string } },
  ) {
    if (!file) {
      throw new BadRequestException('Adjunta el archivo Excel de inventario');
    }
    const organizationId = req.user.tenantId ?? req.user.tenant_id;
    if (!organizationId) {
      throw new BadRequestException('No se pudo determinar la organización');
    }
    return this.service.startImportJob({
      organizationId,
      userId: req.user.id,
      fiscalConfigurationId: dto.fiscal_configuration_id,
      billingBranchId: dto.billing_branch_id,
      warehouseId: dto.warehouse_id,
      stockMode: dto.stock_mode,
      file,
    });
  }

  @Get('jobs/:jobId')
  @RequirePermission(ENTITY_CODE, 'Create')
  @ApiOperation({
    summary: 'Progreso / resultado de un trabajo de importación',
  })
  getJob(
    @Param('jobId') jobId: string,
    @Req() req: { user: { tenantId?: string; tenant_id?: string } },
  ) {
    const organizationId = req.user.tenantId ?? req.user.tenant_id;
    if (!organizationId) {
      throw new BadRequestException('No se pudo determinar la organización');
    }
    return this.service.getJobStatus(jobId, organizationId);
  }

  @Get('warehouses/:warehouseId/stock')
  @RequirePermission(ENTITY_CODE, 'Create')
  @ApiOperation({ summary: 'Existencia que ya tiene el almacén (se pregunta si sumar o reemplazar)' })
  getWarehouseStock(@Param('warehouseId', ParseUUIDPipe) warehouseId: string, @Req() req: AuthRequest) {
    return this.service.getWarehouseStock(warehouseId, this.organizationId(req));
  }

  @Get('reset')
  @RequirePermission(ENTITY_CODE, 'Read')
  @ApiOperation({ summary: 'Qué se borraría al limpiar los datos de prueba y si el usuario puede hacerlo' })
  previewReset(@Req() req: AuthRequest) {
    return this.organizationReset.preview(this.organizationId(req), req.user.id);
  }

  @Get('reset/status')
  @RequirePermission(ENTITY_CODE, 'Delete')
  @ApiOperation({ summary: 'Avance del borrado de los datos de prueba' })
  getResetStatus(@Req() req: AuthRequest) {
    return this.organizationReset.getState(this.organizationId(req));
  }

  @Post('reset')
  @RequirePermission(ENTITY_CODE, 'Delete')
  @ApiOperation({ summary: 'Borrar los datos de prueba. Respalda antes y corre en segundo plano.' })
  startReset(@Body() dto: ResetOrganizationDto, @Req() req: AuthRequest) {
    return this.organizationReset.start({
      organizationId: this.organizationId(req),
      userId: req.user.id,
      confirmation: dto.confirmation,
      includeQuotations: dto.include_quotations,
    });
  }

  private organizationId(req: AuthRequest): string {
    const organizationId = req.user.tenantId ?? req.user.tenant_id;
    if (!organizationId) {
      throw new BadRequestException('No se pudo determinar la organización');
    }
    return organizationId;
  }
}
