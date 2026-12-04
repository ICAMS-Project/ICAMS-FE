import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  CreateRagChatSessionDto,
  DeleteRagChatSessionResponse,
  RagChatSession,
  UpdateRagChatSessionDto,
} from "./types";

export const ragChatSessionService = {
  /** GET /rag-chat-sessions — Lấy tối đa 50 phiên chat gần nhất của user */
  async getAll(): Promise<RagChatSession[]> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.RAG_CHAT_SESSIONS.BASE);
    if (Array.isArray(response)) return response as RagChatSession[];
    if (
      response &&
      typeof response === "object" &&
      Array.isArray((response as { data?: unknown }).data)
    ) {
      return (response as { data: RagChatSession[] }).data;
    }
    return [];
  },

  /** GET /rag-chat-sessions/:id — Chi tiết một phiên chat */
  async getById(id: string): Promise<RagChatSession> {
    return apiClient.get<RagChatSession>(
      API_ENDPOINTS.RAG_CHAT_SESSIONS.BY_ID(id)
    ) as unknown as Promise<RagChatSession>;
  },

  /** POST /rag-chat-sessions — Tạo phiên chat mới (tùy chọn) */
  async create(data: CreateRagChatSessionDto = {}): Promise<RagChatSession> {
    return apiClient.post<RagChatSession>(
      API_ENDPOINTS.RAG_CHAT_SESSIONS.BASE,
      data
    ) as unknown as Promise<RagChatSession>;
  },

  /** PATCH /rag-chat-sessions/:id — Đổi tên hoặc cập nhật workspace */
  async update(id: string, data: UpdateRagChatSessionDto): Promise<RagChatSession> {
    return apiClient.patch<RagChatSession>(
      API_ENDPOINTS.RAG_CHAT_SESSIONS.BY_ID(id),
      data
    ) as unknown as Promise<RagChatSession>;
  },

  /** DELETE /rag-chat-sessions/:id — Xóa phiên chat và toàn bộ tin nhắn bên trong */
  async remove(id: string): Promise<DeleteRagChatSessionResponse> {
    return apiClient.delete<DeleteRagChatSessionResponse>(
      API_ENDPOINTS.RAG_CHAT_SESSIONS.BY_ID(id)
    ) as unknown as Promise<DeleteRagChatSessionResponse>;
  },
};
