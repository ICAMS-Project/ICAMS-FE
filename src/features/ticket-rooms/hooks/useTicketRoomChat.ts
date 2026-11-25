import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/store";
import { QUERY_KEYS } from "@/shared/constants";
import {
  getTicketSocket,
  ticketSocketEmitter,
} from "../socket";
import { ticketRoomService } from "../services";
import type {
  TicketMessage,
  TicketRoomStatus,
  UserPresenceEvent,
  UserTypingEvent,
  MessagesReadEvent,
  TicketStatusChangedEvent,
  TicketAssignedEvent,
  TicketMessageType,
} from "../types";

export interface UseTicketRoomChatOptions {
  ticketRoomId?: string;
  onStatusChanged?: (status: TicketRoomStatus) => void;
  onTicketAssigned?: (event: TicketAssignedEvent) => void;
}

export function useTicketRoomChat({
  ticketRoomId,
  onStatusChanged,
  onTicketAssigned,
}: UseTicketRoomChatOptions) {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const storedUserId = useAuthStore((state) => state.userId);
  const currentUserId = currentUser?.id || storedUserId;

  const checkIsMe = useCallback(
    (msg: TicketMessage | null | undefined) => {
      if (!msg) return false;
      const senderObj = msg.sender;
      const senderId = senderObj?.id || msg.senderId;
      const senderEmail = senderObj?.email;

      if (currentUserId && senderId && String(senderId) === String(currentUserId)) {
        return true;
      }
      if (currentUser?.id && senderId && String(senderId) === String(currentUser.id)) {
        return true;
      }
      if (
        currentUser?.email &&
        senderEmail &&
        currentUser.email.toLowerCase() === senderEmail.toLowerCase()
      ) {
        return true;
      }
      return false;
    },
    [currentUserId, currentUser]
  );

  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [typingUsers, setTypingUsers] = useState<Record<string, { name?: string; isTyping: boolean }>>({});
  const [activeUsers, setActiveUsers] = useState<string[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  const typingTimeoutRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const selfTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMarkedReadRoomIdRef = useRef<string | null>(null);
  const onStatusChangedRef = useRef(onStatusChanged);
  const onTicketAssignedRef = useRef(onTicketAssigned);

  useEffect(() => {
    onStatusChangedRef.current = onStatusChanged;
  }, [onStatusChanged]);

  useEffect(() => {
    onTicketAssignedRef.current = onTicketAssigned;
  }, [onTicketAssigned]);

  const [prevTicketRoomId, setPrevTicketRoomId] = useState(ticketRoomId);
  if (ticketRoomId !== prevTicketRoomId) {
    setPrevTicketRoomId(ticketRoomId);
    if (!ticketRoomId) {
      setMessages([]);
      setIsLoadingHistory(false);
    } else {
      setIsLoadingHistory(true);
      setPage(1);
      setHasMore(true);
    }
  }

  // 1. Join room, listen to socket events, and fallback REST API if needed
  useEffect(() => {
    if (!ticketRoomId) {
      lastMarkedReadRoomIdRef.current = null;
      return;
    }

    const socket = getTicketSocket();

    // Vào phòng qua socket.emit("join_room") kèm ack theo FE_CHAT_NOTIFICATION_GUIDE.md
    ticketSocketEmitter.joinRoom(ticketRoomId, (ack) => {
      setIsLoadingHistory(false);
      if (ack?.status === "ok" || ack?.success !== false) {
        const historyList = ack?.history_chat || ack?.history || ack?.messages || (Array.isArray(ack) ? ack : null);
        if (Array.isArray(historyList) && historyList.length > 0) {
          setMessages(historyList);
        }
      }
    });

    // Fallback: nếu socket mất kết nối hoặc không nhận được lịch sử sau 1.5s, fetch qua REST API
    const fallbackTimer = setTimeout(() => {
      ticketRoomService
        .getMessages(ticketRoomId, { page: 1, limit: 50 })
        .then((restMessages) => {
          if (Array.isArray(restMessages) && restMessages.length > 0) {
            setMessages((prev) => {
              if (prev.length === 0) return restMessages;
              // Merge deduplicated
              const existingIds = new Set(prev.map((m) => m.id));
              const newItems = restMessages.filter((m) => !existingIds.has(m.id));
              return [...newItems, ...prev];
            });
          }
        })
        .catch(() => {})
        .finally(() => {
          setIsLoadingHistory(false);
        });
    }, 1500);

    // Đánh dấu đã đọc qua cả Socket và REST fallback (chỉ chạy duy nhất 1 lần khi vào phòng)
    if (lastMarkedReadRoomIdRef.current !== ticketRoomId) {
      lastMarkedReadRoomIdRef.current = ticketRoomId;
      ticketSocketEmitter.markRead(ticketRoomId);
      ticketRoomService.markMessagesRead(ticketRoomId).catch(() => {});
    }

    // Lắng nghe history_chat (FE_CHAT_NOTIFICATION_GUIDE.md Section 4.2 ①)
    const handleHistoryChat = (
      data:
        | TicketMessage[]
        | { ticketRoomId?: string; history_chat?: TicketMessage[]; messages?: TicketMessage[] }
    ) => {
      setIsLoadingHistory(false);
      clearTimeout(fallbackTimer);
      if (Array.isArray(data)) {
        setMessages(data);
      } else if (data?.history_chat && Array.isArray(data.history_chat)) {
        if (!data.ticketRoomId || data.ticketRoomId === ticketRoomId) {
          setMessages(data.history_chat);
        }
      } else if (data?.messages && Array.isArray(data.messages)) {
        if (!data.ticketRoomId || data.ticketRoomId === ticketRoomId) {
          setMessages(data.messages);
        }
      }
    };

    // Lắng nghe new_message (FE_CHAT_NOTIFICATION_GUIDE.md Section 4.2 ②)
    const handleNewMessage = (msg: TicketMessage) => {
      if (!msg) return;
      if (!msg.ticketRoomId || msg.ticketRoomId === ticketRoomId) {
        const isFromMe = checkIsMe(msg);
        // Tin nhắn mới của chính mình thì ban đầu chắc chắn là chưa đọc (isRead: false)
        const normalizedMsg: TicketMessage = isFromMe
          ? { ...msg, isRead: false }
          : msg;

        setMessages((prev) => {
          if (prev.some((m) => m.id === normalizedMsg.id)) {
            return prev.map((m) => (m.id === normalizedMsg.id ? normalizedMsg : m));
          }
          return [...prev, normalizedMsg];
        });

        // Chỉ tự động đánh dấu đã đọc khi tin nhắn này là do ĐỐI PHƯƠNG gửi
        if (!isFromMe) {
          ticketSocketEmitter.markRead(ticketRoomId);
          ticketRoomService.markMessagesRead(ticketRoomId).catch(() => {});
        }
      }
    };

    // Lắng nghe user_joined
    const handleUserJoined = (data: UserPresenceEvent) => {
      if (data?.ticketRoomId === ticketRoomId && data?.userId) {
        setActiveUsers((prev) => Array.from(new Set([...prev, data.userId])));
      }
    };

    // Lắng nghe user_left
    const handleUserLeft = (data: UserPresenceEvent) => {
      if (data?.ticketRoomId === ticketRoomId && data?.userId) {
        setActiveUsers((prev) => prev.filter((id) => id !== data.userId));
      }
    };

    // Lắng nghe user_typing (FE_CHAT_NOTIFICATION_GUIDE.md Section 4.2 ③)
    const handleUserTyping = (data: UserTypingEvent) => {
      if (!data || data.ticketRoomId !== ticketRoomId) return;
      if (data.userId === currentUserId) return;

      const senderName = data.fullName || data.user?.fullName || "Người dùng";

      if (data.isTyping) {
        if (typingTimeoutRef.current[data.userId]) {
          clearTimeout(typingTimeoutRef.current[data.userId]);
        }

        setTypingUsers((prev) => ({
          ...prev,
          [data.userId]: { name: senderName, isTyping: true },
        }));

        typingTimeoutRef.current[data.userId] = setTimeout(() => {
          setTypingUsers((prev) => {
            const next = { ...prev };
            delete next[data.userId];
            return next;
          });
        }, 3000);
      } else {
        if (typingTimeoutRef.current[data.userId]) {
          clearTimeout(typingTimeoutRef.current[data.userId]);
          delete typingTimeoutRef.current[data.userId];
        }
        setTypingUsers((prev) => {
          const next = { ...prev };
          delete next[data.userId];
          return next;
        });
      }
    };

    // Lắng nghe messages_read (FE_CHAT_NOTIFICATION_GUIDE.md Section 4.2 ④)
    const handleMessagesRead = (data: MessagesReadEvent) => {
      if (data?.ticketRoomId === ticketRoomId) {
        // data.readBy là userId của người vừa đọc tin nhắn
        // Nếu chính mình là người vừa gọi mark_read, KHÔNG đánh dấu tin nhắn của mình là đã xem bởi đối phương
        const readById = data.readBy || (data as MessagesReadEvent & { userId?: string })?.userId;
        const isReadByMe =
          Boolean(readById) &&
          (String(readById) === String(currentUserId) ||
            String(readById) === String(currentUser?.id));

        if (!isReadByMe) {
          // Đối phương (Admin / người nhận) đã đọc -> đánh dấu các tin nhắn của tôi là đã xem
          setMessages((prev) =>
            prev.map((msg) => (checkIsMe(msg) ? { ...msg, isRead: true } : msg))
          );
        }
      }
    };

    // Lắng nghe ticket_status_changed (FE_CHAT_NOTIFICATION_GUIDE.md Section 4.2 ⑤)
    const handleStatusChanged = (data: TicketStatusChangedEvent) => {
      if (data?.ticketRoomId === ticketRoomId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.TICKET_ROOM_DETAIL(ticketRoomId),
        });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
        onStatusChangedRef.current?.(data.status);
      }
    };

    // Lắng nghe ticket_assigned (khi Admin trả lời lần đầu hoặc được phân công)
    const handleTicketAssigned = (data: TicketAssignedEvent) => {
      if (data?.ticketRoomId === ticketRoomId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.TICKET_ROOM_DETAIL(ticketRoomId),
        });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
        onTicketAssignedRef.current?.(data);
        onStatusChangedRef.current?.("in_progress");
      }
    };

    socket.on("history_chat", handleHistoryChat);
    socket.on("new_message", handleNewMessage);
    socket.on("user_joined", handleUserJoined);
    socket.on("user_left", handleUserLeft);
    socket.on("user_typing", handleUserTyping);
    socket.on("messages_read", handleMessagesRead);
    socket.on("ticket_status_changed", handleStatusChanged);
    socket.on("ticket_assigned", handleTicketAssigned);

    return () => {
      clearTimeout(fallbackTimer);
      ticketSocketEmitter.leaveRoom(ticketRoomId);

      socket.off("history_chat", handleHistoryChat);
      socket.off("new_message", handleNewMessage);
      socket.off("user_joined", handleUserJoined);
      socket.off("user_left", handleUserLeft);
      socket.off("user_typing", handleUserTyping);
      socket.off("messages_read", handleMessagesRead);
      socket.off("ticket_status_changed", handleStatusChanged);
      socket.off("ticket_assigned", handleTicketAssigned);

      Object.values(typingTimeoutRef.current).forEach((t) => clearTimeout(t));
      typingTimeoutRef.current = {};
      lastMarkedReadRoomIdRef.current = null;
    };
  }, [ticketRoomId, currentUserId, currentUser?.id, checkIsMe, queryClient]);

  // 2. Gửi tin nhắn (ưu tiên Socket kèm ACK, tự động fallback REST API)
  const sendMessage = useCallback(
    async (
      content: string,
      options?: {
        messageType?: TicketMessageType;
        storageObjectId?: string | null;
      }
    ) => {
      if (!ticketRoomId || !content.trim()) return;
      const text = content.trim();

      const socket = getTicketSocket();
      ticketSocketEmitter.setTyping(ticketRoomId, false);
      if (selfTypingTimerRef.current) {
        clearTimeout(selfTypingTimerRef.current);
        selfTypingTimerRef.current = null;
      }

      if (socket.connected) {
        ticketSocketEmitter.sendMessage(ticketRoomId, text, {
          messageType: options?.messageType || "text",
          storageObjectId: options?.storageObjectId || null,
          onAck: (ack) => {
            if (ack?.status === "ok" && ack?.data) {
              const newMsg = { ...ack.data, isRead: false };
              setMessages((prev) =>
                prev.some((m) => m.id === newMsg.id)
                  ? prev.map((m) => (m.id === newMsg.id ? newMsg : m))
                  : [...prev, newMsg]
              );
            }
          },
        });
      } else {
        // Fallback gửi qua REST API POST /ticket-rooms/{ticketRoomId}/messages
        try {
          const sent = await ticketRoomService.sendMessage(ticketRoomId, {
            content: text,
            messageType: options?.messageType || "text",
            storageObjectId: options?.storageObjectId || null,
          });
          if (sent) {
            const newMsg = { ...sent, isRead: false };
            setMessages((prev) =>
              prev.some((m) => m.id === newMsg.id)
                ? prev.map((m) => (m.id === newMsg.id ? newMsg : m))
                : [...prev, newMsg]
            );
          }
        } catch (err) {
          console.error("Gửi tin nhắn qua REST API thất bại:", err);
        }
      }
    },
    [ticketRoomId]
  );

  // 3. Tải thêm tin nhắn cũ (phân trang GET /ticket-rooms/{ticketRoomId}/messages)
  const loadMoreMessages = useCallback(async () => {
    if (!ticketRoomId || isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    try {
      const nextPage = page + 1;
      const olderMessages = await ticketRoomService.getMessages(ticketRoomId, {
        page: nextPage,
        limit: 50,
      });

      if (!olderMessages || olderMessages.length === 0) {
        setHasMore(false);
      } else {
        setPage(nextPage);
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const newItems = olderMessages.filter((m) => !existingIds.has(m.id));
          if (newItems.length === 0) {
            setHasMore(false);
            return prev;
          }
          return [...newItems, ...prev];
        });
      }
    } catch {
      setHasMore(false);
    } finally {
      setIsLoadingMore(false);
    }
  }, [ticketRoomId, page, hasMore, isLoadingMore]);

  // 4. Báo typing khi gõ phím
  const handleTypingInput = useCallback(() => {
    if (!ticketRoomId) return;

    ticketSocketEmitter.setTyping(ticketRoomId, true);

    if (selfTypingTimerRef.current) {
      clearTimeout(selfTypingTimerRef.current);
    }

    selfTypingTimerRef.current = setTimeout(() => {
      ticketSocketEmitter.setTyping(ticketRoomId, false);
      selfTypingTimerRef.current = null;
    }, 2000);
  }, [ticketRoomId]);

  // 5. Đánh dấu đã đọc thủ công
  const markAsRead = useCallback(() => {
    if (!ticketRoomId) return;
    ticketSocketEmitter.markRead(ticketRoomId);
    ticketRoomService.markMessagesRead(ticketRoomId).catch(() => {});
  }, [ticketRoomId]);

  const activeTypingNames = Object.values(typingUsers)
    .filter((u) => u.isTyping && u.name)
    .map((u) => u.name as string);

  return {
    messages,
    isLoadingHistory,
    sendMessage,
    handleTypingInput,
    markAsRead,
    activeTypingNames,
    activeUsers,
    loadMoreMessages,
    hasMore,
    isLoadingMore,
  };
}
