import { Body, Controller, HttpCode, Post, Req, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { callerFrom, parseHistory } from '../ai/utils/agent-input.util';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { LedgerAgentConfirmDto, LedgerAgentTurnDto } from './dto/general-ledger.dto';
import { LedgerAgentService } from './services/ledger-agent.service';

/** Agente de IA de Contabilidad. Cada herramienta y cada tarjeta revisan además su propio permiso. */
@ApiTags('General ledger')
@Controller('tenant/general-ledger/agent')
@UseGuards(JwtAuthGuard, PermissionGuard)
@ApiBearerAuth()
export class LedgerAgentController {
  constructor(private readonly agent: LedgerAgentService) {}

  @Post('turn')
  @HttpCode(200)
  @RequirePermissions({ entityType: 'general_ledger', action: 'Read' })
  @UseInterceptors(FilesInterceptor('files', 4, { limits: { fileSize: 11 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Un mensaje del chat. Los cambios regresan como tarjetas; no guarda nada' })
  turn(@Req() req: any, @Body() dto: LedgerAgentTurnDto, @UploadedFiles() files: Express.Multer.File[]) {
    return this.agent.turn(
      callerFrom(req.user),
      { fiscalId: dto.fiscal_configuration_id, period: dto.period },
      { message: dto.message ?? '', history: parseHistory(dto.history), files: files ?? [] },
    );
  }

  @Post('confirm')
  @HttpCode(200)
  @RequirePermissions({ entityType: 'general_ledger', action: 'Read' })
  @ApiOperation({ summary: 'Guardar lo confirmado en una tarjeta. Falla si el mes está cerrado o presentado' })
  confirm(@Req() req: any, @Body() dto: LedgerAgentConfirmDto) {
    return this.agent.confirm(callerFrom(req.user), dto.fiscal_configuration_id, dto.kind, dto.payload);
  }
}
