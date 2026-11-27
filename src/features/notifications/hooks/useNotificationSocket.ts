import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import { QUERY_KEYS } from "@/shared/constants";
import {
  connectTicketSocket,
  disconnectTicketSocket,
} from "@/features/ticket-rooms/socket";
import type { AppNotification, NotificationListResponse } from "../types";
import { resolveNotificationTargetRoute } from "../utils/notificationMeta";
import { notificationService } from "../services";

// Tránh hiển thị trùng lặp Toast nếu nhiều component cùng gọi useNotificationSocket
const processedNotificationIds = new Set<string>();

/**
 * Hook lắng nghe sự kiện WebSocket `new_notification` từ room `user_{userId}`
 * Theo Mục 6.3 và Mục 7 trong FE_NOTIFICATIONS_GUIDE.md
 */
export function useNotificationSocket() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { access_token, role, user } = useAuthStore();
  const isAdmin = isSystemAdmin(user?.role || role);

  useEffect(() => {
    if (!access_token) {
      disconnectTicketSocket();
      return;
    }

    const socket = connectTicketSocket(access_token);

    const handleNewNotification = (newNotif: AppNotification) => {
      if (!newNotif) return;

      const notifKey =
        newNotif.id || `${newNotif.type}-${newNotif.createdAt}-${newNotif.title}`;
      if (processedNotificationIds.has(notifKey)) {
        return;
      }
      processedNotificationIds.add(notifKey);
      if (processedNotificationIds.size > 200) {
        const firstKey = processedNotificationIds.values().next().value;
        if (firstKey) processedNotificationIds.delete(firstKey);
      }

      // 1. Đưa thông báo mới lên đầu danh sách trong cache React Query
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: QUERY_KEYS.NOTIFICATIONS },
        (old) => {
          if (!old || !Array.isArray(old.data)) return old;
          if (old.data.some((n) => n.id === newNotif.id)) return old;
          return {
            ...old,
            total: (old.total || 0) + 1,
            unreadCount: (old.unreadCount || 0) + 1,
            data: [
              {
                ...newNotif,
                isRead: newNotif.isRead ?? false,
                createdAt: newNotif.createdAt || new Date().toISOString(),
              },
              ...old.data,
            ],
          };
        }
      );

      // 2. Tăng số lượng unreadCount trên badge quả chuông (+1)
      queryClient.setQueryData<{ unreadCount: number }>(
        QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
        (old) => ({
          unreadCount: (old?.unreadCount ?? 0) + 1,
        })
      );

      // Đồng bộ lại từ server để đảm bảo chính xác tuyệt đối
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
      });

      // 3. Invalidate dữ liệu nghiệp vụ liên quan theo từng loại thông báo (9 loại)
      switch (newNotif.type) {
        case "chat_message":
        case "support_ticket":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
          break;
        case "workspace_invite":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WORKSPACES });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MY_WORKSPACES });
          break;
        case "meeting_invite":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
          break;
        case "upload_completed":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_UPLOADS });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
          break;
        case "analyze_completed":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TRANSCRIPTS });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_SEGMENTS });
          break;
        case "summary_completed":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES });
          queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.MEETING_MINUTES_MY,
          });
          break;
        case "request_revision_created":
        case "request_revision_updated":
          queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.REQUEST_REVISIONS,
          });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES });
          break;
        default:
          break;
      }

      // 4. Hiện popup Toast thông báo góc màn hình kèm nút điều hướng
      const targetRoute = resolveNotificationTargetRoute(newNotif, isAdmin);
      toast.info(newNotif.title || "Thông báo mới", {
        description: newNotif.message,
        duration: 5000,
        action: targetRoute
          ? {
              label: "Xem ngay",
              onClick: () => {
                if (newNotif.id && !newNotif.isRead) {
                  notificationService.markAsRead(newNotif.id).catch(() => {});
                }
                navigate(targetRoute);
              },
            }
          : undefined,
      });
    };

    const handleReconnect = () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
      });
    };

    socket.on("new_notification", handleNewNotification);
    socket.on("connect", handleReconnect);

    return () => {
      socket.off("new_notification", handleNewNotification);
      socket.off("connect", handleReconnect);
    };
  }, [access_token, isAdmin, navigate, queryClient]);
}

