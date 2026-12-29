import { AgentConfirmDto, AgentTurnDto } from '../../ai/dto/agent.dto';
import { PriceAgentService } from '../services/price-agent.service';
export declare class PriceAgentController {
    private readonly agent;
    constructor(agent: PriceAgentService);
    turn(req: any, dto: AgentTurnDto, files: Express.Multer.File[]): Promise<import("../../ai/agent.types").AgentTurnResult<import("../../ai/agent.types").AgentCard>>;
    confirm(req: any, dto: AgentConfirmDto): Promise<import("../../ai/agent.types").AgentConfirmResult>;
}
