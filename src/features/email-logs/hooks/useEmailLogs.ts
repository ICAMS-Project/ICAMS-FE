import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { emailLogsService } from "../services";
import type {
  CreateEmailLogDto,
  GetEmailLogsParams,
  UpdateEmailLogDto,
} from "../types";

export function useEmailLogs(params?: GetEmailLogsParams) {
  return useQuery({
    queryKey: QUERY_KEYS.EMAIL_LOGS_LIST(params),
    queryFn: () => emailLogsService.getAll(params),
  });
}

export function useEmailLogDetail(id?: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.EMAIL_LOG_DETAIL(id ?? ""),
    queryFn: () => emailLogsService.getById(id!),
    enabled: Boolean(id),
  });
}

export function useCreateEmailLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateEmailLogDto) => emailLogsService.create(data),
    onSuccess: () => {
      toast.success("Tạo bản ghi log email thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMAIL_LOGS });
    },
    onError: () => {
      toast.error("Không thể tạo bản ghi log email.");
    },
  });
}

export function useUpdateEmailLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateEmailLogDto }) =>
      emailLogsService.update(id, data),
    onSuccess: (_, variables) => {
      toast.success("Cập nhật log email thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMAIL_LOGS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.EMAIL_LOG_DETAIL(variables.id),
      });
    },
    onError: () => {
      toast.error("Không thể cập nhật log email.");
    },
  });
}

export function useDeleteEmailLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => emailLogsService.remove(id),
    onSuccess: () => {
      toast.success("Đã xóa bản ghi log email!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMAIL_LOGS });
    },
    onError: () => {
      toast.error("Không thể xóa bản ghi log email.");
    },
  });
}
