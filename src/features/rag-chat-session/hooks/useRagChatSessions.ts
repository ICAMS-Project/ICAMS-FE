import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { useTranslation } from "@/shared/i18n";
import { ragChatSessionService } from "../services";
import type { CreateRagChatSessionDto, UpdateRagChatSessionDto } from "../types";

export function useRagChatSessions(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.RAG_CHAT_SESSIONS,
    queryFn: () => ragChatSessionService.getAll(),
    enabled: options?.enabled ?? true,
  });
}

export function useRagChatSessionDetail(id?: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.RAG_CHAT_SESSION_DETAIL(id || ""),
    queryFn: () => ragChatSessionService.getById(id!),
    enabled: !!id,
  });
}

export function useCreateRagChatSession(options?: {
  onSuccess?: (session: Awaited<ReturnType<typeof ragChatSessionService.create>>) => void;
}) {
  const queryClient = useQueryClient();
  const { tr } = useTranslation();

  return useMutation({
    mutationFn: (data: CreateRagChatSessionDto = {}) =>
      ragChatSessionService.create(data),
    onSuccess: (session) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RAG_CHAT_SESSIONS });
      options?.onSuccess?.(session);
    },
    onError: () => {
      toast.error(
        tr("Không thể tạo phiên chat mới.", "Failed to create new chat session.")
      );
    },
  });
}

export function useUpdateRagChatSession(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();
  const { tr } = useTranslation();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRagChatSessionDto }) =>
      ragChatSessionService.update(id, data),
    onSuccess: (_, variables) => {
      toast.success(tr("Đã cập nhật phiên chat.", "Chat session updated."));
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RAG_CHAT_SESSIONS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.RAG_CHAT_SESSION_DETAIL(variables.id),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.RAG_CHAT_MESSAGES_BY_SESSION(variables.id),
      });
      options?.onSuccess?.();
    },
    onError: () => {
      toast.error(
        tr("Cập nhật phiên chat thất bại.", "Failed to update chat session.")
      );
    },
  });
}

export function useDeleteRagChatSession(options?: {
  onSuccess?: (deletedId: string) => void;
}) {
  const queryClient = useQueryClient();
  const { tr } = useTranslation();

  return useMutation({
    mutationFn: (id: string) => ragChatSessionService.remove(id),
    onSuccess: (_, deletedId) => {
      toast.success(tr("Đã xóa phiên chat thành công!", "Chat session deleted!"));
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RAG_CHAT_SESSIONS });
      queryClient.removeQueries({
        queryKey: QUERY_KEYS.RAG_CHAT_SESSION_DETAIL(deletedId),
      });
      queryClient.removeQueries({
        queryKey: QUERY_KEYS.RAG_CHAT_MESSAGES_BY_SESSION(deletedId),
      });
      options?.onSuccess?.(deletedId);
    },
    onError: () => {
      toast.error(
        tr("Xóa phiên chat thất bại, vui lòng thử lại.", "Failed to delete chat session.")
      );
    },
  });
}
