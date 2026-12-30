import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { AuthModule } from '../auth/auth.module';
import { RBACModule } from '../rbac/rbac.module';
import { AccessAssistantController } from './access-assistant.controller';
import { AccessAgentService } from './services/access-agent.service';
import { AccessChangeService } from './services/access-change.service';
import { AccessDataService } from './services/access-data.service';
import { AccessSessionService } from './services/access-session.service';

@Module({
  imports: [AiModule, AuthModule, RBACModule],
  controllers: [AccessAssistantController],
  providers: [
    AccessSessionService,
    AccessDataService,
    AccessChangeService,
    AccessAgentService,
  ],
})
export class AccessAssistantModule {}
