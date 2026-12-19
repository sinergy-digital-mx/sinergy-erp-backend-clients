import { Repository } from 'typeorm';
import { PriceList } from '../../entities/products/price-list.entity';
import { CreatePriceListDto } from './dto/create-price-list.dto';
import { UpdatePriceListDto } from './dto/update-price-list.dto';
export declare const PRICE_LISTS_BY_FISCAL_SUBMODULE = "price_lists_by_fiscal";
export declare const PRICE_LISTS_BY_BRANCH_SUBMODULE = "price_lists_by_branch";
export type PriceListView = PriceList & {
    razon_social: string | null;
    sucursal: string | null;
};
export declare class PriceListService {
    private readonly priceListRepository;
    constructor(priceListRepository: Repository<PriceList>);
    byFiscalEnabled(tenantId: string): Promise<boolean>;
    private resolveFiscal;
    private resolveBranch;
    create(dto: CreatePriceListDto, tenantId: string): Promise<PriceList>;
    findAll(tenantId: string, fiscalId?: string | null, branchId?: string | null): Promise<PriceListView[]>;
    findOne(id: string, tenantId: string): Promise<PriceList>;
    update(id: string, dto: UpdatePriceListDto, tenantId: string): Promise<PriceList>;
    private placeAt;
    duplicate(id: string, tenantId: string, input: {
        name: string;
        fiscal_configuration_id?: string | null;
        billing_branch_id?: string | null;
    }): Promise<PriceListView>;
    private branchNames;
    private fiscalNames;
    private normalize;
    remove(id: string, tenantId: string): Promise<void>;
}
