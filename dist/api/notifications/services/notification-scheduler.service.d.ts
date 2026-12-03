import { Repository } from 'typeorm';
import { NotificationRule } from '../../../entities/notifications/notification-rule.entity';
import { NotificationRulesService } from './notification-rules.service';
export declare function isNotificationsSchedulerEnabled(value?: string | undefined): boolean;
export declare class NotificationSchedulerService {
    private readonly ruleRepo;
    private readonly rules;
    private readonly logger;
    private running;
    constructor(ruleRepo: Repository<NotificationRule>, rules: NotificationRulesService);
    tick(): Promise<void>;
    runDue(now?: Date): Promise<void>;
}
