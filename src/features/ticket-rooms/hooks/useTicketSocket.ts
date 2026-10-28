import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import { QUERY_KEYS } from "@/shared/constants";
import {
  connectTicketSocket,
  getTicketSocket,
  disconnectTicketSocket,
} from "../socket";
import type {
  TicketRoom,
  NewTicketMessageEvent,
  TicketStatusChangedEvent,
  RealtimeNotification,
} from "../types";

export function useTicketSocket() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { access_token, role, user } = useAuthStore();
  const [isConnected, setIsConnected] = useState(false);
  const isAdmin = isSystemAdmin(user?.role || role);

  useEffect(() => {
    if (!access_token) {
      disconnectTicketSocket();
      setIsConnected(false);
      return;
    }

    const socket = connectTicketSocket(access_token);

    const handleConnect = () => {
      setIsConnected(true);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    // 1. Khi server xác thực JWT thành công (FE_CHAT_NOTIFICATION_GUIDE.md Section 3)
    const handleConnected = (_data: { message?: string; userId?: string; role?: string }) => {
      setIsConnected(true);
    };

    // 2. Khi lỗi xác thực socket
    const handleAuthError = (err: { message: string }) => {
      const msg = err?.message || "Lỗi xác thực kết nối WebSocket";
      toast.error(msg, { id: "ticket-socket-auth-error" });
    };

    // 3. (Kênh System Admin) Khi có ticket room mới (Section 4.2 ⑥)
    const handleNewTicketRoom = (data: any) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
      const room: TicketRoom | undefined = data?.ticketRoom || (data?.id ? data : undefined);
      if (isAdmin && room) {
        toast.info(`Yêu cầu hỗ trợ mới: "${room.title || "Ticket mới"}"`, {
          description: "Khách hàng vừa mở một phòng yêu cầu hỗ trợ mới.",
          action: {
            label: "Xem ngay",
            onClick: () => navigate(`/admin/tickets`),
          },
        });
      }
    };

    // 4. (Kênh System Admin) Khi có tin nhắn mới ngoài kênh (Section 2)
    const handleNewTicketMessage = (data: NewTicketMessageEvent) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
      if (isAdmin) {
        toast.info("Tin nhắn hỗ trợ mới", {
          description: data?.message?.content || "Bạn có tin nhắn ticket mới",
          action: {
            label: "Mở chat",
            onClick: () => navigate(`/admin/tickets`),
          },
        });
      }
    };

    // 5. Khi trạng thái phòng thay đổi (Section 4.2 ⑤)
    const handleTicketStatusChanged = (data: TicketStatusChangedEvent) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
      if (data?.ticketRoomId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.TICKET_ROOM_DETAIL(data.ticketRoomId),
        });
      }
    };

    // 6. Xử lý Realtime Notifications từ kênh cá nhân user_{userId} (Section 5)
    const handleNewNotification = (notif: RealtimeNotification) => {
      if (!notif) return;

      switch (notif.type) {
        case "chat_message":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
          toast.info(notif.title || "Tin nhắn mới từ phòng hỗ trợ", {
            description: notif.message,
            action: notif.ticketRoom?.id
              ? {
                  label: "Xem",
                  onClick: () =>
                    navigate(isAdmin ? `/admin/tickets` : `/tickets`),
                }
              : undefined,
          });
          break;

        case "support_ticket":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
          if (isAdmin) {
            toast.info(notif.title || "Yêu cầu hỗ trợ mới", {
              description: notif.message,
              action: {
                label: "Kiểm tra",
                onClick: () => navigate("/admin/tickets"),
              },
            });
          }
          break;

        case "workspace_invite":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WORKSPACES });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MY_WORKSPACES });
          toast.success(notif.title || "Lời mời tham gia Không gian làm việc", {
            description: notif.message,
          });
          break;

        case "meeting_invite":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS });
          toast.success(notif.title || "Lời mời tham gia cuộc họp", {
            description: notif.message,
            action: notif.meetingRecord?.id
              ? {
                  label: "Vào họp",
                  onClick: () => navigate(`/meetings/${notif.meetingRecord?.id}`),
                }
              : undefined,
          });
          break;

        case "upload_completed":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_UPLOADS });
          toast.success(notif.title || "Tải lên âm thanh thành công", {
            description: notif.message,
          });
          break;

        case "analyze_completed":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TRANSCRIPTS });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_SEGMENTS });
          toast.success(notif.title || "Phân tích âm thanh hoàn tất", {
            description: notif.message,
          });
          break;

        case "summary_completed":
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES });
          toast.success(notif.title || "Tóm tắt cuộc họp hoàn tất", {
            description: notif.message,
          });
          break;

        default:
          toast(notif.title || "Thông báo hệ thống", {
            description: notif.message,
          });
          break;
      }
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connected", handleConnected);
    socket.on("auth_error", handleAuthError);
    socket.on("new_ticket_room", handleNewTicketRoom);
    socket.on("new_ticket_message", handleNewTicketMessage);
    socket.on("ticket_status_changed", handleTicketStatusChanged);
    socket.on("new_notification", handleNewNotification);

    if (socket.connected) {
      setIsConnected(true);
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connected", handleConnected);
      socket.off("auth_error", handleAuthError);
      socket.off("new_ticket_room", handleNewTicketRoom);
      socket.off("new_ticket_message", handleNewTicketMessage);
      socket.off("ticket_status_changed", handleTicketStatusChanged);
      socket.off("new_notification", handleNewNotification);
    };
  }, [access_token, isAdmin, queryClient, navigate]);

  return {
    socket: getTicketSocket(),
    isConnected,
  };
}
