export type ConnectSenderType = 'user' | 'agent' | 'assistant' | 'system';

export interface ConnectRoom {
  id: string;
  tenantId: string;
  createdByPersonId: string;
  title: string | null;
  type: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConnectParticipant {
  id: string;
  roomId: string;
  personId: string;
  displayName: string | null;
  createdAt: string;
}

export interface ConnectMessage {
  id: string;
  roomId: string;
  senderPersonId: string | null;
  senderType: ConnectSenderType;
  content: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface ConnectMessageInput {
  roomId: string;
  content: string;
}
