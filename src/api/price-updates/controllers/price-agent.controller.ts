import { Body, Controller, HttpCode, Post, Req, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AgentConfirmDto, AgentTurnDto } from '../../ai/dto/agent.dto';
import { callerFrom, parseHistory } from '../../ai/utils/agent-input.util';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequireAnyPermissions } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { PRICE_UPDATE_ENTITY_CODE as ENTITY } from '../price-updates.constants';
import { PriceAgentService } from '../services/price-agent.service';

const ENTER = ['Read', 'ViewMenu', 'Costs'].map((action) => ({ entityType: ENTITY, action }));

/** Agente de IA de precios. Cada herramienta y cada tarjeta revisan además su propio permiso. */
@ApiTags('Actualización de precio · agente de IA')
@ApiBearerAuth()
@Controller('tenant/price-updates/agent')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class PriceAgentController {
  constructor(private readonly agent: PriceAgentService) {}

  @Post('turn')
  @HttpCode(200)
  @RequireAnyPermissions(...ENTER)
  @UseInterceptors(FilesInterceptor('files', 4, { limits: { fileSize: 11 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Un mensaje del chat. Los cambios regresan como tarjetas; no guarda nada' })
  turn(@Req() req: any, @Body() dto: AgentTurnDto, @UploadedFiles() files: Express.Multer.File[]) {
    return this.agent.turn(callerFrom(req.user), {
      message: dto.message ?? '',
      history: parseHistory(dto.history),
      files: files ?? [],
    });
  }

  @Post('confirm')
  @HttpCode(200)
  @RequireAnyPermissions(...ENTER)
  @ApiOperation({ summary: 'Guardar lo confirmado en una tarjeta' })
  confirm(@Req() req: any, @Body() dto: AgentConfirmDto) {
    return this.agent.confirm(callerFrom(req.user), dto.kind, dto.payload);
  }
}
