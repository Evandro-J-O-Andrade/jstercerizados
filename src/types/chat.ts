export interface ChatRoom {
  id: string;
  visitorId: string;
  agentId: string | null;
  status: 'waiting' | 'active' | 'closed';
  subject: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  role: 'visitor' | 'agent' | 'assistant' | 'user' | 'system';
  content: string;
  createdAt: string;
}

export interface ChatAgent {
  id: string;
  name: string;
  email: string;
  status: 'online' | 'offline' | 'busy';
}

export type ChatMode = 'bot' | 'ai' | 'human';
export const CHAT_ROUTES = ['deterministic', 'ai', 'human', 'action'] as const;
export type ChatRoute = (typeof CHAT_ROUTES)[number];

export const CHAT_ACTION_HREFS = [
  '/cadastro/candidato',
  '/entrar/candidato',
  '/vagas',
  '/empresas/divulgar-vaga',
  '/servicos',
  '/contato',
] as const;

export interface ChatAction {
  type: 'navigate';
  label: string;
  href: (typeof CHAT_ACTION_HREFS)[number];
}

export interface RouteChatInput {
  text: string;
  role?: 'user';
  /** Optional confidence of a classification, on a scale from 0 to 1. */
  confidence?: number;
}

export type RouteDecision =
  | { route: 'deterministic'; reply: string }
  | { route: 'ai' }
  | { route: 'human'; reason: 'explicit_request' | 'low_confidence' }
  | { route: 'action'; reply: string; actions: ChatAction[] };

export interface ChatResponse {
  ok: boolean;
  reply?: string;
  error?: string;
  actions?: ChatAction[];
  route?: ChatRoute;
}

export const CHAT_MAX_HISTORY = 12;
export const CHAT_MAX_BODY_BYTES = 32 * 1024;
export const CHAT_MAX_MESSAGE_LENGTH = 4_000;
