import {
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AgentCaller } from '../ai/agent.types';
import { callerFrom, parseHistory } from '../ai/utils/agent-input.util';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AccessConfirmDto,
  AccessSessionDto,
  AccessTurnDto,
  OpenAccessSessionDto,
} from './dto/access-assistant.dto';
import { AccessAgentService } from './services/access-agent.service';
import { AccessSessionService } from './services/access-session.service';

/**
 * Asistente de accesos. El acceso no depende de un permiso que se pueda repartir: `AccessSessionService` revisa en la
 * base, en cada llamada, que quien pide tenga el rol administrador de su organización y una sesión viva.
 */
@ApiTags('Roles y permisos · asistente de IA')
@ApiBearerAuth()
@Controller('tenant/access-assistant')
@UseGuards(JwtAuthGuard)
export class AccessAssistantController {
  constructor(
    private readonly sessions: AccessSessionService,
    private readonly agent: AccessAgentService,
  ) {}

  @Post('session')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Abrir la sesión con la contraseña. Dura máximo 20 minutos, 10 sin uso',
  })
  open(@Req() req: any, @Body() dto: OpenAccessSessionDto) {
    return this.sessions.open(caller(req), dto.password);
  }

  @Post('session/close')
  @HttpCode(204)
  @ApiOperation({ summary: 'Cerrar la sesión' })
  close(@Req() req: any, @Body() dto: AccessSessionDto) {
    return this.sessions.close(caller(req), dto.session_token);
  }

  @Post('turn')
  @HttpCode(200)
  @UseInterceptors(
    FilesInterceptor('files', 4, { limits: { fileSize: 11 * 1024 * 1024 } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      'Un mensaje del chat. Los cambios regresan como tarjetas; no guarda nada',
  })
  turn(
    @Req() req: any,
    @Body() dto: AccessTurnDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.agent.turn(caller(req), dto.session_token, {
      message: dto.message ?? '',
      history: parseHistory(dto.history),
      files: files ?? [],
    });
  }

  @Post('confirm')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Aplicar el cambio de una tarjeta. Solo llega su id: el contenido está en el servidor',
  })
  confirm(@Req() req: any, @Body() dto: AccessConfirmDto) {
    return this.agent.confirm(caller(req), dto.session_token, dto.payload);
  }
}

/** La organización sale del JWT. Un encabezado que apunte a otra se rechaza en lugar de ignorarse. */
function caller(req: any): AgentCaller {
  const from = callerFrom(req.user ?? {});
  const header = req.headers?.['x-tenant-id'];
  if (header && header !== from.tenantId)
    throw new ForbiddenException('Solo puedes trabajar con tu propia empresa.');
  return from;
}
