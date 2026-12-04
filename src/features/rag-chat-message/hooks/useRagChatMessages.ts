import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { useTranslation } from "@/shared/i18n";
import { ragChatMessageService } from "../services";
import type {
  AskRagChatPayload,
  AskRagChatResponse,
  SearchRagPayload,
  SearchRagResponse,
} from "../types";

export function useRagChatSessionMessages(sessionId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.RAG_CHAT_MESSAGES_BY_SESSION(sessionId || ""),
    queryFn: () => ragChatMessageService.getBySessionId(sessionId!),
    enabled: !!sessionId,
    retry: (failureCount, error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 404) return false;
      return failureCount < 2;
    },
  });
}

export function useAskRagChat(options?: {
  onSuccess?: (res: AskRagChatResponse) => void;
  onNotFound?: () => void;
}) {
  const queryClient = useQueryClient();
  const { tr } = useTranslation();

  return useMutation({
    mutationFn: (payload: AskRagChatPayload) => ragChatMessageService.ask(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RAG_CHAT_SESSIONS });
      if (res?.sessionId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.RAG_CHAT_MESSAGES_BY_SESSION(res.sessionId),
        });
      }
      options?.onSuccess?.(res);
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { status?: number; data?: { message?: string } };
      };
      const status = err?.response?.status;
      if (status === 404) {
        toast.error(
          tr(
            "Phiên chat không tồn tại hoặc đã bị xóa. Đã chuyển sang cuộc trò chuyện mới.",
            "Chat session not found. Switched to a new conversation."
          )
        );
        options?.onNotFound?.();
        return;
      }
      toast.error(
        err?.response?.data?.message ||
          tr(
            "Không thể nhận phản hồi từ trợ lý AI. Vui lòng thử lại.",
            "Failed to get AI response. Please try again."
          )
      );
    },
  });
}

export function useSearchRagChat(options?: {
  onSuccess?: (res: SearchRagResponse) => void;
}) {
  const { tr } = useTranslation();

  return useMutation({
    mutationFn: (payload: SearchRagPayload) => ragChatMessageService.search(payload),
    onSuccess: (res) => {
      options?.onSuccess?.(res);
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(
        err?.response?.data?.message ||
          tr("Tìm kiếm ngữ nghĩa thất bại.", "Semantic search failed.")
      );
    },
  });
}
