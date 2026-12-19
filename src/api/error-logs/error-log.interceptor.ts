import { CallHandler, ExecutionContext, HttpException, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ErrorLogsService } from './error-logs.service';

/**
 * Guarda cada error 500 del servidor con la organización del usuario (req.user.tenant_id).
 * Los 4xx (validaciones, permisos, no encontrado) no se guardan: son respuestas esperadas.
 * No guarda el cuerpo ni la query de la petición (pueden traer datos personales).
 */
@Injectable()
export class ErrorLogInterceptor implements NestInterceptor {
  constructor(private readonly errorLogs: ErrorLogsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }
    return next.handle().pipe(
      catchError((error: unknown) => {
        try {
          const status = error instanceof HttpException ? error.getStatus() : 500;
          const request = context.switchToHttp().getRequest();
          const tenantId: string | undefined = request?.user?.tenant_id;
          if (status >= 500 && tenantId) {
            const err = error as { name?: string; message?: string; stack?: string; constructor?: { name?: string } };
            const controller = context.getClass()?.name;
            const handler = context.getHandler()?.name;
            this.errorLogs.record({
              tenantId,
              userId: request.user?.id ?? request.user?.userId ?? null,
              method: request.method,
              path: String(request.originalUrl || request.url || '').split('?')[0],
              route: request.route?.path ?? (controller && handler ? `${controller}.${handler}` : null),
              statusCode: status,
              errorName: err?.constructor?.name || err?.name || null,
              message: err?.message || String(error),
              stack: err?.stack ?? null,
            });
          }
        } catch {
          // Guardar el error nunca debe cambiar la respuesta.
        }
        return throwError(() => error);
      }),
    );
  }
}
