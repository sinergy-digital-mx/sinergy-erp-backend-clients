import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  PERMISSIONS_ANY_KEY,
  PERMISSIONS_KEY,
  RequiredPermission,
} from '../decorators/require-permissions.decorator';
import { userHasJwtPermission } from '../utils/jwt-permission.util';

/**
 * Revisa los permisos que vienen en el token, siempre de la organización de la sesión
 * (no toma en cuenta `X-Tenant-ID`). Lo del método manda sobre lo de la clase;
 * una lista vacía en el método lo deja abierto a cualquier usuario con sesión.
 */
@Injectable()
export class JwtPermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest().user;
    const can = (permission: RequiredPermission) =>
      userHasJwtPermission(user, permission.entityType, permission.action);

    for (const target of [context.getHandler(), context.getClass()]) {
      const all = this.reflector.get<RequiredPermission[]>(PERMISSIONS_KEY, target);
      const any = this.reflector.get<RequiredPermission[]>(PERMISSIONS_ANY_KEY, target);
      if (!all && !any) continue;
      if ((all?.length && !all.every(can)) || (any?.length && !any.some(can))) {
        throw new ForbiddenException('No tienes permiso para hacer esto. Pídelo a un administrador.');
      }
      return true;
    }
    return true;
  }
}
