import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlannerPlacement } from '../../entities/planner/planner-placement.entity';
import { Module as ModuleEntity, TenantModule } from '../../entities/rbac';
import { AuthModule } from '../auth/auth.module';
import { TenantModuleValidationGuard } from '../auth/tenant-module-validation.guard';
import { RBACModule } from '../rbac/rbac.module';
import { ShippingsModule } from '../shippings/shippings.module';
import { PlannerController } from './planner.controller';
import { PlannerService } from './planner.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PlannerPlacement, TenantModule, ModuleEntity]),
    AuthModule,
    RBACModule,
    ShippingsModule,
  ],
  controllers: [PlannerController],
  providers: [PlannerService, TenantModuleValidationGuard],
  exports: [PlannerService],
})
export class PlannerModule {}
