import { useState, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { useAuthStore } from "@/features/auth/store";
import { notificationService } from "../services";
import type {
  AppNotification,
  GetNotificationsQueryParams,
  NotificationListResponse,
} from "../types";

/**
 * Hook lấy danh sách thông báo có phân trang & lọc isRead (GET /notifications)
 */
export function useNotificationsList(params?: GetNotificationsQueryParams) {
  const accessToken = useAuthStore((s) => s.access_token);

  return useQuery({
    queryKey: QUERY_KEYS.NOTIFICATIONS_LIST(params),
    queryFn: () => notificationService.getAll(params),
    enabled: !!accessToken,
  });
}

/**
 * Hook lấy số lượng thông báo chưa đọc (GET /notifications/unread-count)
 */
export function useUnreadNotificationCount() {
  const accessToken = useAuthStore((s) => s.access_token);

  return useQuery({
    queryKey: QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
    queryFn: () => notificationService.getUnreadCount(),
    enabled: !!accessToken,
    refetchInterval: 60000, // Đồng bộ định kỳ mỗi 60s phòng khi rớt gói socket
  });
}

/**
 * Hook đánh dấu 1 thông báo là đã đọc (PATCH /notifications/{id}/read)
 */
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onMutate: async (id: string) => {
      // Optimistic update danh sách thông báo trong cache
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: QUERY_KEYS.NOTIFICATIONS },
        (old) => {
          if (!old || !Array.isArray(old.data)) return old;
          const target = old.data.find((n) => n.id === id);
          const wasUnread = target && !target.isRead;
          return {
            ...old,
            unreadCount: wasUnread
              ? Math.max(0, (old.unreadCount || 0) - 1)
              : old.unreadCount,
            data: old.data.map((n) =>
              n.id === id ? { ...n, isRead: true } : n
            ),
          };
        }
      );

      queryClient.setQueryData<{ unreadCount: number }>(
        QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
        (old) => ({
          unreadCount: Math.max(0, (old?.unreadCount ?? 1) - 1),
        })
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
      });
    },
  });
}

/**
 * Hook đánh dấu TẤT CẢ thông báo là đã đọc (PATCH /notifications/read-all)
 */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onMutate: async () => {
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: QUERY_KEYS.NOTIFICATIONS },
        (old) => {
          if (!old || !Array.isArray(old.data)) return old;
          return {
            ...old,
            unreadCount: 0,
            data: old.data.map((n) => ({ ...n, isRead: true })),
          };
        }
      );

      queryClient.setQueryData<{ unreadCount: number }>(
        QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
        { unreadCount: 0 }
      );
    },
    onSuccess: () => {
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc");
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error?.response?.data?.message ||
          "Không thể đánh dấu tất cả thông báo là đã đọc"
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
      });
    },
  });
}

/**
 * Hook xóa 1 thông báo theo ID (DELETE /notifications/{id})
 */
export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => notificationService.delete(id),
    onMutate: async (id: string) => {
      let wasUnread = false;

      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: QUERY_KEYS.NOTIFICATIONS },
        (old) => {
          if (!old || !Array.isArray(old.data)) return old;
          const target = old.data.find((n) => n.id === id);
          if (target && !target.isRead) {
            wasUnread = true;
          }
          return {
            ...old,
            total: Math.max(0, (old.total || 1) - 1),
            unreadCount:
              target && !target.isRead
                ? Math.max(0, (old.unreadCount || 1) - 1)
                : old.unreadCount,
            data: old.data.filter((n) => n.id !== id),
          };
        }
      );

      if (wasUnread) {
        queryClient.setQueryData<{ unreadCount: number }>(
          QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
          (old) => ({
            unreadCount: Math.max(0, (old?.unreadCount ?? 1) - 1),
          })
        );
      }
    },
    onSuccess: () => {
      toast.success("Đã xóa thông báo");
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Xóa thông báo thất bại");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
      });
    },
  });
}

/**
 * Unified Hook `useNotifications` theo chuẩn Mục 8.1 trong FE_NOTIFICATIONS_GUIDE.md
 * Kết hợp React Query cache để đồng bộ tức thời giữa Header Bell Dropdown và trang NotificationsPage
 */
export function useNotifications(initialParams?: GetNotificationsQueryParams) {
  const [params, setParams] = useState<GetNotificationsQueryParams>({
    page: initialParams?.page ?? 1,
    limit: initialParams?.limit ?? 15,
    isRead: initialParams?.isRead,
  });

  const listQuery = useNotificationsList(params);
  const unreadQuery = useUnreadNotificationCount();
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();

  const notifications: AppNotification[] = listQuery.data?.data ?? [];
  const unreadCount: number =
    unreadQuery.data?.unreadCount ?? listQuery.data?.unreadCount ?? 0;
  const total: number = listQuery.data?.total ?? notifications.length;
  const page: number = listQuery.data?.page ?? params.page ?? 1;
  const limit: number = listQuery.data?.limit ?? params.limit ?? 15;
  const totalPages: number = listQuery.data?.totalPages ?? 1;

  const fetchNotifications = useCallback(
    (pageNum = 1, isReadFilter?: boolean, customLimit?: number) => {
      setParams((prev) => ({
        page: pageNum,
        limit: customLimit ?? prev.limit ?? 15,
        isRead: isReadFilter,
      }));
    },
    []
  );

  const fetchUnreadCount = useCallback(() => {
    return unreadQuery.refetch();
  }, [unreadQuery]);

  const markAsRead = useCallback(
    async (id: string) => {
      await markReadMutation.mutateAsync(id);
    },
    [markReadMutation]
  );

  const markAllAsRead = useCallback(async () => {
    await markAllReadMutation.mutateAsync();
  }, [markAllReadMutation]);

  const deleteNotification = useCallback(
    async (id: string) => {
      await deleteMutation.mutateAsync(id);
    },
    [deleteMutation]
  );

  return {
    notifications,
    unreadCount,
    total,
    page,
    limit,
    totalPages,
    loading: listQuery.isLoading || listQuery.isFetching,
    isLoading: listQuery.isLoading,
    isFetching: listQuery.isFetching,
    params,
    setParams,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refetch: listQuery.refetch,
  };
}

