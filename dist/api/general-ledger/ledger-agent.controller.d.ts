import { LedgerAgentConfirmDto, LedgerAgentTurnDto } from './dto/general-ledger.dto';
import { LedgerAgentService } from './services/ledger-agent.service';
export declare class LedgerAgentController {
    private readonly agent;
    constructor(agent: LedgerAgentService);
    turn(req: any, dto: LedgerAgentTurnDto, files: Express.Multer.File[]): Promise<import("../ai/agent.types").AgentTurnResult<import("../ai/agent.types").AgentCard>>;
    confirm(req: any, dto: LedgerAgentConfirmDto): Promise<import("../ai/agent.types").AgentConfirmResult>;
}
