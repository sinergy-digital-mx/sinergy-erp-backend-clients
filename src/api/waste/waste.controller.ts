import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TenantModuleValidationGuard } from '../auth/tenant-module-validation.guard';
import { userHasJwtPermission } from '../rbac/utils/jwt-permission.util';
import {
  CreateWasteDto,
  UpdateWasteResolutionDto,
  WasteListQueryDto,
  WasteReportQueryDto,
} from './dto/waste.dto';
import { WasteService } from './waste.service';

/** Módulo Mermas (código de módulo `waste`, permisos `waste:*`). */
@ApiTags('Waste')
@Controller('tenant/waste')
@UseGuards(JwtAuthGuard, TenantModuleValidationGuard)
@ApiBearerAuth()
export class WasteController {
  constructor(private readonly waste: WasteService) {}

  @Get()
  @ApiOperation({ summary: 'Listar mermas con filtros y totales del periodo' })
  list(@Query() query: WasteListQueryDto, @Req() req: any) {
    this.assertCan(req.user, ['Read', 'ViewMenu'], 'No puedes consultar las mermas');
    return this.waste.list(req.user.tenant_id, query);
  }

  @Get('report')
  @ApiOperation({ summary: 'Reporte de mermas por producto y por mes' })
  report(@Query() query: WasteReportQueryDto, @Req() req: any) {
    this.assertCan(req.user, ['Read', 'ViewMenu'], 'No puedes consultar las mermas');
    return this.waste.report(req.user.tenant_id, query);
  }

  @Get('batches')
  @ApiOperation({ summary: 'Buscar lotes con existencia para registrar merma' })
  batches(@Query('search') search: string | undefined, @Req() req: any) {
    this.assertCan(req.user, ['Create'], 'No puedes registrar mermas');
    return this.waste.searchBatches(req.user.tenant_id, search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de una merma' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    this.assertCan(req.user, ['Read', 'ViewMenu'], 'No puedes consultar las mermas');
    return this.waste.findOne(req.user.tenant_id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar merma de un lote en inventario' })
  create(@Body() dto: CreateWasteDto, @Req() req: any) {
    this.assertCan(req.user, ['Create'], 'No puedes registrar mermas');
    return this.waste.createFromInventory(req.user.tenant_id, req.user.id, dto);
  }

  @Patch(':id/resolution')
  @ApiOperation({ summary: 'Actualizar el seguimiento con el proveedor' })
  updateResolution(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateWasteResolutionDto,
    @Req() req: any,
  ) {
    this.assertCan(req.user, ['Update'], 'No puedes actualizar el seguimiento de mermas');
    return this.waste.updateResolution(req.user.tenant_id, req.user.id, id, dto);
  }

  private assertCan(user: any, actions: string[], message: string): void {
    if (actions.some((action) => userHasJwtPermission(user, 'waste', action))) {
      return;
    }
    throw new ForbiddenException(message);
  }
}
