import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { workspaceService } from "../services";
import { searchWorkspaceTranscriptsSchema } from "../schema";
import type {
  CreateWorkspaceDto,
  UpdateWorkspaceDto,
  AssignUserToWorkspaceDto,
  GetWorkspacesParams,
  SearchWorkspaceTranscriptsParams,
} from "../types";

export function useSearchWorkspaceTranscripts(
  params: SearchWorkspaceTranscriptsParams,
  options?: { enabled?: boolean }
) {
  const validation = searchWorkspaceTranscriptsSchema.safeParse(params);
  const hasValidQuery = validation.success;
  return useQuery({
    queryKey: QUERY_KEYS.WORKSPACE_TRANSCRIPTS_SEARCH(params),
    queryFn: () => workspaceService.searchTranscripts(params),
    enabled:
      options?.enabled !== undefined
        ? options.enabled && hasValidQuery
        : hasValidQuery,
  });
}

export const useSearchTranscripts = useSearchWorkspaceTranscripts;

export function useWorkspaces(
  params?: GetWorkspacesParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: params ? [...QUERY_KEYS.WORKSPACES, params] : QUERY_KEYS.WORKSPACES,
    queryFn: () => workspaceService.getAll(params),
    enabled: options?.enabled ?? true,
  });
}

export function useMyWorkspaces(
  params?: GetWorkspacesParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: params ? [...QUERY_KEYS.MY_WORKSPACES, params] : QUERY_KEYS.MY_WORKSPACES,
    queryFn: () => workspaceService.getMyWorkspaces(params),
    enabled: options?.enabled ?? true,
  });
}

export function useWorkspaceDetail(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.WORKSPACE_DETAIL(id),
    queryFn: () => workspaceService.getById(id),
    enabled: !!id,
  });
}

export function useCreateWorkspace(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateWorkspaceDto) => workspaceService.create(data),
    onSuccess: () => {
      toast.success("Tạo không gian làm việc thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WORKSPACES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MY_WORKSPACES });
      options?.onSuccess?.();
    },
    onError: () => {
      toast.error("Tạo không gian làm việc thất bại, vui lòng thử lại.");
    },
  });
}

export function useUpdateWorkspace(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateWorkspaceDto }) =>
      workspaceService.update(id, data),
    onSuccess: (_, variables) => {
      toast.success("Cập nhật không gian làm việc thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WORKSPACES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MY_WORKSPACES });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.WORKSPACE_DETAIL(variables.id),
      });
      options?.onSuccess?.();
    },
    onError: () => {
      toast.error("Cập nhật không gian làm việc thất bại, vui lòng thử lại.");
    },
  });
}

export function useDeleteWorkspace(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => workspaceService.softDelete(id),
    onSuccess: (_, id) => {
      toast.success("Đã thay đổi trạng thái không gian làm việc thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WORKSPACES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MY_WORKSPACES });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.WORKSPACE_DETAIL(id),
      });
      options?.onSuccess?.();
    },
    onError: () => {
      toast.error("Thao tác thay đổi trạng thái thất bại, vui lòng thử lại.");
    },
  });
}

export function useAssignUserToWorkspace(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workspaceId,
      data,
    }: {
      workspaceId: string;
      data: AssignUserToWorkspaceDto;
    }) => workspaceService.assignUser(workspaceId, data),
    onSuccess: (_, variables) => {
      toast.success("Gán người dùng vào không gian làm việc thành công!");
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.WORKSPACE_DETAIL(variables.workspaceId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WORKSPACES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MY_WORKSPACES });
      options?.onSuccess?.();
    },
    onError: () => {
      toast.error("Gán người dùng thất bại, vui lòng kiểm tra lại thông tin.");
    },
  });
}

export function useRemoveUserFromWorkspace(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workspaceId,
      userId,
    }: {
      workspaceId: string;
      userId: string;
    }) => workspaceService.removeUser(workspaceId, userId),
    onSuccess: (_, variables) => {
      toast.success("Đã xóa người dùng khỏi không gian làm việc!");
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.WORKSPACE_DETAIL(variables.workspaceId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WORKSPACES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MY_WORKSPACES });
      options?.onSuccess?.();
    },
    onError: () => {
      toast.error("Xóa người dùng thất bại, vui lòng thử lại.");
    },
  });
}
