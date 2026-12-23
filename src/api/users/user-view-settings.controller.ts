import { BadRequestException, Body, Controller, Get, Param, Put, Req, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserViewSetting } from '../../entities/users/user-view-setting.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { resolveRequestUserId } from '../../common/utils/request-user.util';

const VIEW_KEY = /^[a-z0-9][a-z0-9-]{1,59}$/;
const MAX_SETTINGS_LENGTH = 20_000;

/** Preferencias de vista del usuario en sesión; nadie ve ni cambia las de otro. */
@Controller('tenant/user-view-settings')
@UseGuards(JwtAuthGuard)
export class UserViewSettingsController {
  constructor(
    @InjectRepository(UserViewSetting)
    private readonly repo: Repository<UserViewSetting>,
  ) {}

  @Get(':viewKey')
  async get(@Param('viewKey') viewKey: string, @Req() req: any) {
    const row = await this.repo.findOne({ where: this.key(viewKey, req) });
    return { settings: row?.settings ?? null };
  }

  @Put(':viewKey')
  async save(@Param('viewKey') viewKey: string, @Body() body: { settings?: unknown }, @Req() req: any) {
    const settings = body?.settings;
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      throw new BadRequestException('Configuración no válida');
    }
    if (JSON.stringify(settings).length > MAX_SETTINGS_LENGTH) {
      throw new BadRequestException('La configuración es demasiado grande');
    }
    const key = this.key(viewKey, req);
    const current = await this.repo.findOne({ where: key });
    await this.repo.save({ ...(current ?? key), settings: settings as Record<string, unknown> });
    return { settings };
  }

  private key(viewKey: string, req: any) {
    if (!VIEW_KEY.test(viewKey)) throw new BadRequestException('Vista no válida');
    return { tenant_id: req.user.tenant_id as string, user_id: resolveRequestUserId(req.user), view_key: viewKey };
  }
}
