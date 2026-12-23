import { Body, Controller, Get, Param, ParseUUIDPipe, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequirePermission } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { QueryPurchaseCostsDto, SavePurchaseCostDto } from '../dto/purchase-cost.dto';
import { PRICE_UPDATE_ENTITY_CODE as ENTITY } from '../price-updates.constants';
import { PurchaseCostService } from '../services/purchase-cost.service';

type AuthRequest = { user: { tenant_id: string; id?: string } };

@ApiTags('Actualización de precio · costos de compra')
@ApiBearerAuth()
@Controller('tenant/price-updates/costs')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class PurchaseCostsController {
  constructor(private readonly costs: PurchaseCostService) {}

  @Get()
  @RequirePermission(ENTITY, 'Costs')
  @ApiOperation({ summary: 'Último costo de compra por producto' })
  list(@Query() query: QueryPurchaseCostsDto, @Req() req: AuthRequest) {
    return this.costs.list(req.user.tenant_id, query);
  }

  @Get(':productId/history')
  @RequirePermission(ENTITY, 'Costs')
  @ApiOperation({ summary: 'Últimos costos capturados de un producto' })
  history(@Param('productId', ParseUUIDPipe) productId: string, @Req() req: AuthRequest) {
    return this.costs.history(req.user.tenant_id, productId);
  }

  @Put(':productId')
  @RequirePermission(ENTITY, 'Costs')
  @ApiOperation({
    summary: 'Guardar el costo de un producto',
    description: 'Actualiza la lista de costos y su historial. No cambia precios ni versiones: el borrador lo trae cuando se pide.',
  })
  save(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: SavePurchaseCostDto,
    @Req() req: AuthRequest,
  ) {
    return this.costs.save(req.user.tenant_id, req.user.id ?? null, productId, dto);
  }
}
