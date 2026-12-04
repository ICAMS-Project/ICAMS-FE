export interface RagChatSession {
  id: string;
  userId?: string;
  workspaceId: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
  /** Chỉ có khi gọi GET /rag-chat-sessions */
  messageCount?: number;
}

export interface CreateRagChatSessionDto {
  title?: string;
  workspaceId?: string | null;
}

export interface UpdateRagChatSessionDto {
  title?: string;
  workspaceId?: string | null;
}

export interface DeleteRagChatSessionResponse {
  success: boolean;
  message: string;
  id: string;
}
