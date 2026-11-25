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
  TicketAssignedEvent,
  RealtimeNotification,
} from "../types";

export function useTicketSocket() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { access_token, role, user } = useAuthStore();
  const [isConnected, setIsConnected] = useState(false);
  const isAdmin = isSystemAdmin(user?.role || role);

  if (!access_token && isConnected) {
    setIsConnected(false);
  }

  useEffect(() => {
    if (!access_token) {
      disconnectTicketSocket();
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
    const handleConnected = () => {
      setIsConnected(true);
    };

    // 2. Khi lỗi xác thực socket
    const handleAuthError = (err: { message: string }) => {
      const msg = err?.message || "Lỗi xác thực kết nối WebSocket";
      toast.error(msg, { id: "ticket-socket-auth-error" });
    };

    // 3. (Kênh System Admin) Khi có ticket room mới (Section 4.2 ⑥)
    const handleNewTicketRoom = (data: unknown) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
      const dataObj = data as { ticketRoom?: TicketRoom; id?: string } | null | undefined;
      const room: TicketRoom | undefined = dataObj?.ticketRoom || (dataObj?.id ? (data as TicketRoom) : undefined);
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

    // 5b. Khi phòng hỗ trợ được gán người phụ trách (ticket_assigned)
    const handleTicketAssigned = (data: TicketAssignedEvent) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
      if (data?.ticketRoomId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.TICKET_ROOM_DETAIL(data.ticketRoomId),
        });
      }
    };

    // 6. Xử lý Realtime Notifications từ kênh cá nhân user_{userId} (Đồng bộ cache cho Ticket Rooms)
    const handleNewNotification = (notif: RealtimeNotification) => {
      if (!notif) return;
      if (notif.type === "chat_message" || notif.type === "support_ticket") {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
      }
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.NOTIFICATIONS_UNREAD_COUNT,
      });
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connected", handleConnected);
    socket.on("auth_error", handleAuthError);
    socket.on("new_ticket_room", handleNewTicketRoom);
    socket.on("new_ticket_message", handleNewTicketMessage);
    socket.on("ticket_status_changed", handleTicketStatusChanged);
    socket.on("ticket_assigned", handleTicketAssigned);
    socket.on("new_notification", handleNewNotification);

    if (socket.connected) {
      queueMicrotask(() => setIsConnected(true));
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connected", handleConnected);
      socket.off("auth_error", handleAuthError);
      socket.off("new_ticket_room", handleNewTicketRoom);
      socket.off("new_ticket_message", handleNewTicketMessage);
      socket.off("ticket_status_changed", handleTicketStatusChanged);
      socket.off("ticket_assigned", handleTicketAssigned);
      socket.off("new_notification", handleNewNotification);
    };
  }, [access_token, isAdmin, queryClient, navigate]);

  return {
    socket: getTicketSocket(),
    isConnected,
  };
}
