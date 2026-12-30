/** Usuario que conversa con un agente (sale del JWT, nunca de la IA). */
export interface AgentCaller {
  tenantId: string;
  userId: string;
  name: string;
}

export interface AgentHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

/** Tarjeta con un cambio propuesto. Nada se guarda hasta que el usuario la confirma. */
export interface AgentConfirmCard {
  type: 'confirm';
  /** Qué cambio es; vuelve tal cual al confirmar, junto con `payload`. */
  kind: string;
  title: string;
  subtitle?: string;
  table?: {
    columns: Array<{ label: string; align?: 'right' }>;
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
  /** Lo que lee la IA (se manda como JSON). */
  content: unknown;
  action?: Action;
}

/** Herramienta de un agente de pantalla. Basta uno de los permisos para verla y usarla; lista vacía = el agente revisa el acceso por su cuenta. */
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

/** Respuesta al confirmar una tarjeta. */
export interface AgentConfirmResult {
  message: string;
  link?: AgentLinkCard;
}
