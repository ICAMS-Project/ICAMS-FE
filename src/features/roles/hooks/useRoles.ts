import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { roleService } from "../services";
import { userService } from "@/features/users/services";
import type { CreateRoleDto, Role, UpdateRoleDto } from "../types";

export function useRoles() {
  return useQuery({
    queryKey: QUERY_KEYS.ROLES,
    queryFn: () => roleService.getAll(),
  });
}

export function useRoleDetail(id: string | number) {
  return useQuery({
    queryKey: QUERY_KEYS.ROLE_DETAIL(id),
    queryFn: () => roleService.getById(id),
    enabled: !!id,
  });
}

export function useCreateRole(options?: { onSuccess?: (data: Role) => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateRoleDto) => roleService.create(data),
    onSuccess: (newRole) => {
      toast.success(`Tạo vai trò "${newRole.name || ""}" thành công!`.trim());
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ROLES });
      options?.onSuccess?.(newRole);
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Tạo vai trò thất bại, vui lòng thử lại.";
      toast.error(msg);
    },
  });
}

export function useUpdateRole(options?: { onSuccess?: (data: Role) => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string | number;
      data: UpdateRoleDto;
    }) => roleService.update(id, data),
    onSuccess: (updatedRole, variables) => {
      toast.success(
        `Cập nhật vai trò "${updatedRole.name || ""}" thành công!`.trim()
      );
      queryClient.setQueryData(
        QUERY_KEYS.ROLES,
        (oldData: Role[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.map((r) =>
            r.id === variables.id ? { ...r, ...updatedRole } : r
          );
        }
      );
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.ROLE_DETAIL(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ROLES });
      options?.onSuccess?.(updatedRole);
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Cập nhật vai trò thất bại, vui lòng thử lại.";
      toast.error(msg);
    },
  });
}

export function useToggleRoleStatus(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
    }: {
      id: string | number;
      name?: string;
      currentStatus?: string;
    }) => roleService.toggleStatus(id),
    onSuccess: (_, variables) => {
      const isCurrentlyActive = variables.currentStatus === "active";
      toast.success(
        isCurrentlyActive
          ? `Đã vô hiệu hóa vai trò ${variables.name || ""}`.trim()
          : `Đã kích hoạt vai trò ${variables.name || ""}`.trim()
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ROLES });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.ROLE_DETAIL(variables.id),
      });
      options?.onSuccess?.();
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Thao tác thay đổi trạng thái vai trò thất bại.";
      toast.error(msg);
    },
  });
}

export function useAssignUserRole(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, roleId }: { userId: string; roleId: string }) =>
      userService.update(userId, { roleId }),
    onSuccess: () => {
      toast.success("Gán vai trò cho người dùng thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.USERS });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ROLES });
      options?.onSuccess?.();
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Gán vai trò cho người dùng thất bại, vui lòng thử lại.";
      toast.error(msg);
    },
  });
}
