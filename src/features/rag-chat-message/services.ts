import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  AskRagChatPayload,
  AskRagChatResponse,
  RagSessionMessagesResponse,
  SearchRagPayload,
  SearchRagResponse,
} from "./types";

const RAG_REQUEST_TIMEOUT_MS = 60000;

export const ragChatMessageService = {
  /** GET /rag-chat-messages/session/:sessionId — Lấy toàn bộ tin nhắn trong phiên chat */
  async getBySessionId(sessionId: string): Promise<RagSessionMessagesResponse> {
    return apiClient.get<RagSessionMessagesResponse>(
      API_ENDPOINTS.RAG_CHAT_MESSAGES.SESSION(sessionId)
    ) as unknown as Promise<RagSessionMessagesResponse>;
  },

  /** POST /rag-chat-messages/ask — Hỏi Chatbox RAG (tự tạo session nếu không truyền sessionId) */
  async ask(payload: AskRagChatPayload): Promise<AskRagChatResponse> {
    return apiClient.post<AskRagChatResponse>(
      API_ENDPOINTS.RAG_CHAT_MESSAGES.ASK,
      payload,
      { timeout: RAG_REQUEST_TIMEOUT_MS }
    ) as unknown as Promise<AskRagChatResponse>;
  },

  /** POST /rag-chat-messages/search — Tìm kiếm ngữ nghĩa nhanh (không gọi LLM, không lưu lịch sử) */
  async search(payload: SearchRagPayload): Promise<SearchRagResponse> {
    return apiClient.post<SearchRagResponse>(
      API_ENDPOINTS.RAG_CHAT_MESSAGES.SEARCH,
      payload,
      { timeout: RAG_REQUEST_TIMEOUT_MS }
    ) as unknown as Promise<SearchRagResponse>;
  },
};
