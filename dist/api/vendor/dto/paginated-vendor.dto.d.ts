import { Vendor } from '../../../entities/vendor/vendor.entity';
import { VendorView } from './vendor-view.dto';
export declare class PaginatedVendorDto {
    data: Array<Vendor | VendorView>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}
