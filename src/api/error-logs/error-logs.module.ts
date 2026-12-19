import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Module as RbacModuleEntity, TenantModule } from '../../entities/rbac';
import { AuthModule } from '../auth/auth.module';
import { ErrorLogInterceptor } from './error-log.interceptor';
import { ErrorLogsController } from './error-logs.controller';
import { ErrorLogsService } from './error-logs.service';

@Module({
  imports: [TypeOrmModule.forFeature([TenantModule, RbacModuleEntity]), AuthModule],
  controllers: [ErrorLogsController],
  providers: [ErrorLogsService, { provide: APP_INTERCEPTOR, useClass: ErrorLogInterceptor }],
  exports: [ErrorLogsService],
})
export class ErrorLogsModule {}
