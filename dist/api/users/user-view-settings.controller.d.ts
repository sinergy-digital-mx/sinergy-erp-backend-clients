import { Repository } from 'typeorm';
import { UserViewSetting } from '../../entities/users/user-view-setting.entity';
export declare class UserViewSettingsController {
    private readonly repo;
    constructor(repo: Repository<UserViewSetting>);
    get(viewKey: string, req: any): Promise<{
        settings: Record<string, unknown> | null;
    }>;
    save(viewKey: string, body: {
        settings?: unknown;
    }, req: any): Promise<{
        settings: object;
    }>;
    private key;
}
