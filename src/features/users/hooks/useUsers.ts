import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { userService } from "../services";
import type { UpdateUserDto, User, GetUsersParams } from "../types";
import { useAuthStore } from "@/features/auth/store";

export function useUsers(params?: GetUsersParams) {
  return useQuery({
    queryKey: [QUERY_KEYS.USERS, params],
    queryFn: () => userService.getAll(params),
  });
}

export function useUserDetail(id: string | number) {
  return useQuery({
    queryKey: QUERY_KEYS.USER_DETAIL(id),
    queryFn: () => userService.getById(id),
    enabled: !!id,
  });
}

export function useUpdateUser(options?: { onSuccess?: (data: User) => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string | number;
      data: UpdateUserDto;
    }) => userService.update(id, data),
    onSuccess: (updatedUser, variables) => {
      toast.success("Cập nhật thông tin thành công!");
      
      // Đồng bộ thông tin người dùng hiện tại nếu đang đăng nhập tài khoản này
      const { user: storeUser, setUser } = useAuthStore.getState();
      if (storeUser && String(storeUser.id) === String(variables.id)) {
        setUser({
          ...storeUser,
          fullName: updatedUser.fullName ?? storeUser.fullName,
          email: updatedUser.email ?? storeUser.email,
          phoneNumber: updatedUser.phoneNumber ?? updatedUser.phone ?? storeUser.phoneNumber,
          phone: updatedUser.phoneNumber ?? updatedUser.phone ?? storeUser.phone,
          updatedAt: updatedUser.updatedAt ?? new Date().toISOString(),
        });
      }

      queryClient.setQueryData(
        QUERY_KEYS.USERS,
        (oldData: User[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.map((u) =>
            String(u.id) === String(variables.id) ? { ...u, ...updatedUser } : u
          );
        }
      );
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.USER_DETAIL(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.USERS });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUTH_ME });
      options?.onSuccess?.(updatedUser);
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Cập nhật thông tin thất bại, vui lòng thử lại.";
      toast.error(msg);
    },
  });
}

export function useToggleUserStatus(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
    }: {
      id: string | number;
      fullName?: string;
      currentStatus?: string;
    }) => userService.toggleStatus(id),
    onSuccess: (data: unknown, variables) => {
      const isCurrentlyLocked =
        variables.currentStatus?.toLowerCase().trim() === "ban" ||
        variables.currentStatus?.toLowerCase().trim() === "locked";

      const dataObj = data as { message?: string } | null | undefined;
      const beMessage =
        typeof data === "object" && dataObj?.message
          ? String(dataObj.message).trim()
          : undefined;

      const defaultMsg = isCurrentlyLocked
        ? `Đã kích hoạt tài khoản ${variables.fullName || ""}`.trim()
        : `Đã khóa tài khoản ${variables.fullName || ""}`.trim();

      toast.success(beMessage || defaultMsg);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.USERS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.USER_DETAIL(variables.id),
      });
      options?.onSuccess?.();
    },
    onError: () => {
      toast.error("Thao tác thay đổi trạng thái tài khoản thất bại.");
    },
  });
}
