import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Response,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { TenantContextService } from '../rbac/services/tenant-context.service';
import { ContractsService } from './contracts.service';
import { ContractMonthlyIncomeService } from './contract-monthly-income.service';
import { ContractHoaMonthlyService } from './contract-hoa-monthly.service';
import { ContractsExportService } from './contracts-export.service';
import { ContractPdfService } from './contract-pdf.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { QueryContractsDto } from './dto/query-contracts.dto';
import { QueryMonthlyIncomeDto } from './dto/query-monthly-income.dto';
import { ContractListFilters } from './contract-list-filters.util';

@Controller('tenant/contracts')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class ContractsController {
  constructor(
    private contractsService: ContractsService,
    private monthlyIncomeService: ContractMonthlyIncomeService,
    private hoaMonthlyService: ContractHoaMonthlyService,
    private contractsExportService: ContractsExportService,
    private contractPdfService: ContractPdfService,
    private tenantContext: TenantContextService,
  ) {}

  @Post()
  @RequirePermissions({ entityType: 'Contract', action: 'Create' })
  async create(@Req() req: any, @Body() dto: CreateContractDto) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    return this.contractsService.create(tenantId, dto);
  }

  @Get()
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async findAll(@Req() req: any, @Query() query: QueryContractsDto) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    const pageNum = query.page ?? 1;
    const limitNum = query.limit ?? 20;

    return this.contractsService.findAll(
      tenantId,
      this.toContractFilters(query),
      pageNum,
      limitNum,
    );
  }

  @Get('stats')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async getStats(@Req() req: any, @Query() query: QueryContractsDto) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    return this.contractsService.getContractStats(tenantId, this.toContractFilters(query));
  }

  @Get('monthly-income')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async getMonthlyIncome(@Query() query: QueryMonthlyIncomeDto) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    return this.monthlyIncomeService.getMonthlyIncome(tenantId, query);
  }

  /** Corte mensual de cuotas de mantenimiento (HOA): esperado, cobrado, atraso y lo que entró. */
  @Get('hoa-monthly')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async getHoaMonthly(@Query() query: QueryMonthlyIncomeDto) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    return this.hoaMonthlyService.getHoaMonthly(tenantId, query);
  }

  @Get('by-number/:contractNumber')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async findByNumber(@Param('contractNumber') contractNumber: string, @Req() req: any) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    return this.contractsService.findByContractNumber(tenantId, contractNumber);
  }

  @Get(':id/pdf')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async generatePdf(
    @Param('id') id: string,
    @Req() req: any,
    @Response() res: any,
  ) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }

    const buffer = await this.contractPdfService.generateContractPdf(tenantId, id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="estado-cuenta-${id}.pdf"`);
    res.send(buffer);
  }

  @Get(':id')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async findOne(@Param('id') id: string, @Req() req: any) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    return this.contractsService.findOne(tenantId, id);
  }

  @Put(':id')
  @RequirePermissions({ entityType: 'Contract', action: 'Update' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateContractDto,
    @Req() req: any,
  ) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    return this.contractsService.update(tenantId, id, dto);
  }

  @Delete(':id')
  @RequirePermissions({ entityType: 'Contract', action: 'Delete' })
  async remove(@Param('id') id: string, @Req() req: any) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }
    await this.contractsService.remove(tenantId, id);
    return { success: true };
  }

  @Get('export/excel')
  @RequirePermissions({ entityType: 'Contract', action: 'Read' })
  async exportToExcel(
    @Req() req: any,
    @Response() res: any,
    @Query() query: QueryContractsDto,
  ) {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) {
      throw new Error('Tenant context is required');
    }

    const buffer = await this.contractsExportService.exportToExcel(
      tenantId,
      this.toContractFilters(query),
    );

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="contratos.xlsx"');
    res.send(buffer);
  }

  private toContractFilters(query: QueryContractsDto): ContractListFilters {
    return {
      customerId: query.customerId,
      propertyId: query.propertyId,
      status: query.status,
      hasOverdue: query.hasOverdue === true,
      downPaymentFinanced: query.downPaymentFinanced === true,
      search: query.search,
      group_id: query.group_id,
    };
  }
}
