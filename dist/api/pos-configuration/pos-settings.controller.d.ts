import { PosSettingsService } from './services/pos-settings.service';
import { UpdatePosSettingsDto } from './dto/update-pos-settings.dto';
export declare class PosSettingsController {
    private readonly settings;
    constructor(settings: PosSettingsService);
    get(req: any): Promise<import("./services/pos-settings.service").PosSettingsView>;
    update(dto: UpdatePosSettingsDto, req: any): Promise<import("./services/pos-settings.service").PosSettingsView>;
}
