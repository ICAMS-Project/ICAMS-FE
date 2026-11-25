import { io, Socket } from "socket.io-client";
import { env } from "@/lib/env";
import { useAuthStore } from "@/features/auth/store";
import type {
  TicketMessage,
  UserPresenceEvent,
  UserTypingEvent,
  MessagesReadEvent,
  NewTicketMessageEvent,
  TicketStatusChangedEvent,
  NewTicketRoomEvent,
  RealtimeNotification,
  TicketMessageType,
} from "./types";

let socketInstance: Socket | null = null;

/**
 * Lấy hoặc khởi tạo Socket instance dùng chung
 * Theo FE_CHAT_NOTIFICATION_GUIDE.md
 */
export function getTicketSocket(tokenOverride?: string): Socket {
  const token = tokenOverride || useAuthStore.getState().access_token;

  if (socketInstance) {
    if (
      token &&
      socketInstance.auth &&
      (socketInstance.auth as { token?: string }).token !== token
    ) {
      // Token đã thay đổi, cập nhật auth và reconnect
      socketInstance.auth = { token, authorization: `Bearer ${token}` };
      if (socketInstance.connected) {
        socketInstance.disconnect().connect();
      }
    }
    return socketInstance;
  }

  // Khởi tạo socket connection theo FE_CHAT_NOTIFICATION_GUIDE.md
  const baseUrl = env.API_URL.replace(/\/+$/, "");

  socketInstance = io(baseUrl, {
    autoConnect: false,
    transports: ["websocket"], // Ưu tiên websocket thuần theo tài liệu
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    auth: token ? { token, authorization: `Bearer ${token}` } : {},
    query: token ? { token } : {},
    extraHeaders: token ? { Authorization: `Bearer ${token}` } : {},
  });

  socketInstance.on("connect", () => {
    // Socket kết nối thành công tới server
  });

  socketInstance.on("connect_error", () => {
    // Connection error
  });

  socketInstance.on("disconnect", () => {
    // Disconnected
  });

  return socketInstance;
}

/**
 * Kết nối socket với token hiện tại
 */
export function connectTicketSocket(token?: string): Socket {
  const socket = getTicketSocket(token);
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

/**
 * Ngắt kết nối socket và giải phóng instance
 */
export function createGuestTicketSocket(
  ticketRoomId: string,
  guestName?: string
): Socket {
  const baseUrl = env.API_URL.replace(/\/+$/, "");
  return io(baseUrl, {
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    auth: {
      isGuest: true,
      ticketRoomId,
      guestName: guestName || undefined,
    },
  });
}

export function disconnectTicketSocket(): void {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
}

/**
 * Các hàm emit gửi dữ liệu lên server (Typed Emit Helpers)
 */
export const ticketSocketEmitter = {
  // 1. Vào phòng chat & tải lại toàn bộ lịch sử (socket.emit("join_room"))
  joinRoom(
    ticketRoomId: string,
    onAck?: (ack: { status?: string; ticketRoomId?: string; roomStatus?: string; history_chat?: TicketMessage[]; messages?: TicketMessage[]; [key: string]: unknown }) => void
  ) {
    const socket = getTicketSocket();
    if (onAck) {
      socket.emit("join_room", { ticketRoomId }, onAck);
    } else {
      socket.emit("join_room", { ticketRoomId });
    }
  },

  // 2. Rời phòng chat (socket.emit("leave_room"))
  leaveRoom(ticketRoomId: string) {
    const socket = getTicketSocket();
    socket.emit("leave_room", { ticketRoomId });
  },

  // 3. Gửi tin nhắn mới (socket.emit("send_message"))
  sendMessage(
    ticketRoomId: string,
    content: string,
    options?: {
      messageType?: TicketMessageType;
      storageObjectId?: string | null;
      onAck?: (ack: { status: string; data?: TicketMessage; message?: string }) => void;
    }
  ) {
    const socket = getTicketSocket();
    const payload = {
      ticketRoomId,
      content,
      messageType: options?.messageType || "text",
      storageObjectId: options?.storageObjectId || null,
    };

    if (options?.onAck) {
      socket.emit("send_message", payload, options.onAck);
    } else {
      socket.emit("send_message", payload);
    }
  },

  // 4. Báo đang gõ phím (socket.emit("typing"))
  setTyping(ticketRoomId: string, isTyping: boolean) {
    const socket = getTicketSocket();
    socket.emit("typing", { ticketRoomId, isTyping });
  },

  // 5. Đánh dấu đã đọc toàn bộ tin nhắn trong phòng (socket.emit("mark_read"))
  markRead(ticketRoomId: string) {
    const socket = getTicketSocket();
    socket.emit("mark_read", { ticketRoomId });
  },
};

/**
 * Định nghĩa các kiểu listener socket cho Ticket Rooms & Realtime Notifications
 */
export interface TicketSocketListeners {
  onConnected?: (data: { message: string; userId: string; role: string }) => void;
  onAuthError?: (err: { message: string }) => void;
  onHistoryChat?: (data: { ticketRoomId?: string; history_chat?: TicketMessage[]; messages?: TicketMessage[] } | TicketMessage[]) => void;
  onNewMessage?: (msg: TicketMessage) => void;
  onUserJoined?: (data: UserPresenceEvent) => void;
  onUserLeft?: (data: UserPresenceEvent) => void;
  onUserTyping?: (data: UserTypingEvent) => void;
  onMessagesRead?: (data: MessagesReadEvent) => void;
  onNewTicketRoom?: (data: NewTicketRoomEvent | Record<string, unknown>) => void;
  onNewTicketMessage?: (data: NewTicketMessageEvent) => void;
  onTicketStatusChanged?: (data: TicketStatusChangedEvent) => void;
  onNewNotification?: (notification: RealtimeNotification) => void;
}
