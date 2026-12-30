import { AgentConfirmDto, AgentTurnDto } from '../../ai/dto/agent.dto';
export declare class OpenAccessSessionDto {
    password: string;
}
export declare class AccessSessionDto {
    session_token: string;
}
export declare class AccessTurnDto extends AgentTurnDto {
    session_token: string;
}
export declare class AccessConfirmDto extends AgentConfirmDto {
    session_token: string;
}
