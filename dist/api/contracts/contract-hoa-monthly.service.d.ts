import { Repository } from 'typeorm';
import { Contract } from '../../entities/contracts/contract.entity';
import { QueryMonthlyIncomeDto } from './dto/query-monthly-income.dto';
export declare class ContractHoaMonthlyService {
    private readonly contractRepo;
    constructor(contractRepo: Repository<Contract>);
    getHoaMonthly(tenantId: string, query: QueryMonthlyIncomeDto): Promise<import("./utils/contract-hoa-monthly.util").HoaMonthlyAnalysis>;
    private monthRange;
    private groupFilter;
    private loadQuotas;
    private loadReceipts;
}
