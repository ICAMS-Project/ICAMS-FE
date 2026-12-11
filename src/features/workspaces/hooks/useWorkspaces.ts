import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { useAuthStore } from "@/features/auth/store";
import { isCustomer } from "@/shared/utils/role";
import { workspaceService } from "../services";
import { searchWorkspaceTranscriptsSchema } from "../schema";
import type {
  CreateWorkspaceDto,
  UpdateWorkspaceDto,
  AssignUserToWorkspaceDto,
  GetWorkspacesParams,
  SearchWorkspaceTranscriptsParams,
  Workspace,
  WorkspaceListResponse,
  WorkspacePaginationMeta,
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

function filterInactiveWorkspaces(
  raw: WorkspaceListResponse
): WorkspaceListResponse {
  const isActiveWorkspace = (w: Workspace) =>
    w?.isActive?.toLowerCase() !== "inactive";

  if (Array.isArray(raw)) {
    const filtered = raw.filter(isActiveWorkspace);
    const rawWithMeta = raw as WorkspaceListResponse;
    if (rawWithMeta.data || rawWithMeta.meta) {
      return Object.assign([...filtered], {
        ...(rawWithMeta.data ? { data: filtered } : {}),
        ...(rawWithMeta.meta ? { meta: rawWithMeta.meta } : {}),
      }) as WorkspaceListResponse;
    }
    return filtered as WorkspaceListResponse;
  }

  const rawObj = raw as { data?: Workspace[]; meta?: WorkspacePaginationMeta };
  if (Array.isArray(rawObj.data)) {
    return {
      ...rawObj,
      data: rawObj.data.filter(isActiveWorkspace),
    } as unknown as WorkspaceListResponse;
  }

  return raw;
}

export function useMyWorkspaces(
  params?: GetWorkspacesParams,
  options?: { enabled?: boolean }
) {
  const user = useAuthStore((state) => state.user);
  const role = useAuthStore((state) => state.role);
  const isCustomerUser = isCustomer(user?.role || role);

  return useQuery({
    queryKey: params ? [...QUERY_KEYS.MY_WORKSPACES, params] : QUERY_KEYS.MY_WORKSPACES,
    queryFn: () => workspaceService.getMyWorkspaces(params),
    enabled: options?.enabled ?? true,
    select: (data) => (isCustomerUser ? filterInactiveWorkspaces(data) : data),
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
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string | string[] } } })
          ?.response?.data?.message;
      const formatted = Array.isArray(message) ? message.join(", ") : message;
      toast.error(
        formatted || "Cập nhật không gian làm việc thất bại, vui lòng thử lại."
      );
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
