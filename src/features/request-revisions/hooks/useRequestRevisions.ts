import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { requestRevisionService } from "../services";
import type {
  RequestRevision,
  GetRequestRevisionsQueryParams,
  CreateRequestRevisionDto,
  UpdateRequestRevisionDto,
} from "../types";

export function useRequestRevisions(params?: GetRequestRevisionsQueryParams) {
  return useQuery({
    queryKey: QUERY_KEYS.REQUEST_REVISIONS_LIST(params),
    queryFn: () => requestRevisionService.getAll(params),
  });
}

export function useRequestRevisionDetail(id?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.REQUEST_REVISION_DETAIL(id || ""),
    queryFn: () => requestRevisionService.getById(id || ""),
    enabled: !!id,
  });
}

export function useCreateRequestRevision(options?: {
  onSuccess?: (created: RequestRevision) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateRequestRevisionDto) =>
      requestRevisionService.create(data),
    onSuccess: (created) => {
      toast.success("Đã gửi yêu cầu chỉnh sửa biên bản thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.REQUEST_REVISIONS });
      options?.onSuccess?.(created);
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Gửi yêu cầu chỉnh sửa thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useUpdateRequestRevision(options?: {
  onSuccess?: (updated: RequestRevision) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateRequestRevisionDto;
    }) => requestRevisionService.update(id, data),
    onSuccess: (updated, variables) => {
      toast.success("Cập nhật yêu cầu chỉnh sửa thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.REQUEST_REVISIONS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.REQUEST_REVISION_DETAIL(variables.id),
      });
      options?.onSuccess?.(updated);
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Cập nhật yêu cầu thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useDeleteRequestRevision(options?: {
  onSuccess?: () => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => requestRevisionService.delete(id),
    onSuccess: (_, id) => {
      toast.success("Đã xóa yêu cầu chỉnh sửa thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.REQUEST_REVISIONS });
      queryClient.removeQueries({
        queryKey: QUERY_KEYS.REQUEST_REVISION_DETAIL(id),
      });
      options?.onSuccess?.();
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Xóa yêu cầu chỉnh sửa thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}
