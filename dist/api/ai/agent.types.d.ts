export interface AgentCaller {
    tenantId: string;
    userId: string;
    name: string;
}
export interface AgentHistoryItem {
    role: 'user' | 'assistant';
    text: string;
}
export interface AgentConfirmCard {
    type: 'confirm';
    kind: string;
    title: string;
    subtitle?: string;
    table?: {
        columns: Array<{
            label: string;
            align?: 'right';
        }>;
        rows: string[][];
        total?: string[];
    };
    notes?: string[];
    confirm_label: string;
    danger?: boolean;
    payload: Record<string, unknown>;
}
export interface AgentLinkCard {
    type: 'navigate';
    label: string;
    url: string;
    query?: Record<string, string>;
}
export type AgentCard = AgentConfirmCard | AgentLinkCard;
export interface AgentPermission {
    entity: string;
    action: string;
}
export interface AgentToolResult<Action = AgentCard> {
    content: unknown;
    action?: Action;
}
export interface AgentTool<Context> {
    name: string;
    description: string;
    input_schema: Record<string, unknown>;
    permissions: AgentPermission[];
    run: (context: Context, input: Record<string, unknown>) => Promise<AgentToolResult> | AgentToolResult;
}
export interface AgentTurnResult<Action = AgentCard> {
    reply: string;
    actions: Action[];
    tools_used: string[];
}
export interface AgentConfirmResult {
    message: string;
    link?: AgentLinkCard;
}
