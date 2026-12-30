import { AccessConfirmDto, AccessSessionDto, AccessTurnDto, OpenAccessSessionDto } from './dto/access-assistant.dto';
import { AccessAgentService } from './services/access-agent.service';
import { AccessSessionService } from './services/access-session.service';
export declare class AccessAssistantController {
    private readonly sessions;
    private readonly agent;
    constructor(sessions: AccessSessionService, agent: AccessAgentService);
    open(req: any, dto: OpenAccessSessionDto): Promise<import("./services/access-session.service").AccessSessionState & {
        session_token: string;
    }>;
    close(req: any, dto: AccessSessionDto): Promise<void>;
    turn(req: any, dto: AccessTurnDto, files: Express.Multer.File[]): Promise<import("../ai/agent.types").AgentTurnResult<import("../ai/agent.types").AgentCard> & {
        session: import("./services/access-session.service").AccessSessionState;
    }>;
    confirm(req: any, dto: AccessConfirmDto): Promise<import("../ai/agent.types").AgentConfirmResult & {
        session: import("./services/access-session.service").AccessSessionState;
    }>;
}
