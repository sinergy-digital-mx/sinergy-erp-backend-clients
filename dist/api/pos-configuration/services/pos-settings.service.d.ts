import { Repository } from 'typeorm';
import { PosSettings as PosSettingsRow } from '../../../entities/pos/pos-settings.entity';
export interface PosSettingsView {
    weigh_enabled: boolean;
    cancel_needs_approval: boolean;
}
export declare class PosSettingsService {
    private readonly repo;
    constructor(repo: Repository<PosSettingsRow>);
    get(tenantId: string): Promise<PosSettingsView>;
    update(tenantId: string, userId: string, patch: Partial<PosSettingsView>): Promise<PosSettingsView>;
    private view;
    private isMissingTable;
}
