import { UpdateFolioSettingsDto } from './dto/update-folio-settings.dto';
import { FolioSettingsService } from './folio-settings.service';
export declare class FolioSettingsController {
    private readonly service;
    constructor(service: FolioSettingsService);
    get(req: any): Promise<{
        per_company: boolean;
        companies: {
            id: string;
            name: string;
            code: string;
            example: string;
        }[];
    }>;
    update(dto: UpdateFolioSettingsDto, req: any): Promise<{
        per_company: boolean;
        companies: {
            id: string;
            name: string;
            code: string;
            example: string;
        }[];
    }>;
}
