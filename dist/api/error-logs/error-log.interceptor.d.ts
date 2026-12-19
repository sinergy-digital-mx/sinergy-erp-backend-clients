import { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { ErrorLogsService } from './error-logs.service';
export declare class ErrorLogInterceptor implements NestInterceptor {
    private readonly errorLogs;
    constructor(errorLogs: ErrorLogsService);
    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown>;
}
