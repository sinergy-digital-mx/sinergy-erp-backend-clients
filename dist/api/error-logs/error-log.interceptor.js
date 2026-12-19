"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorLogInterceptor = void 0;
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
const operators_1 = require("rxjs/operators");
const error_logs_service_1 = require("./error-logs.service");
let ErrorLogInterceptor = class ErrorLogInterceptor {
    errorLogs;
    constructor(errorLogs) {
        this.errorLogs = errorLogs;
    }
    intercept(context, next) {
        if (context.getType() !== 'http') {
            return next.handle();
        }
        return next.handle().pipe((0, operators_1.catchError)((error) => {
            try {
                const status = error instanceof common_1.HttpException ? error.getStatus() : 500;
                const request = context.switchToHttp().getRequest();
                const tenantId = request?.user?.tenant_id;
                if (status >= 500 && tenantId) {
                    const err = error;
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
            }
            catch {
            }
            return (0, rxjs_1.throwError)(() => error);
        }));
    }
};
exports.ErrorLogInterceptor = ErrorLogInterceptor;
exports.ErrorLogInterceptor = ErrorLogInterceptor = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [error_logs_service_1.ErrorLogsService])
], ErrorLogInterceptor);
//# sourceMappingURL=error-log.interceptor.js.map