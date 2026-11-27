import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  LifeBuoy,
  Clock,
  Plus,
  RefreshCw,
  Lock,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { QUERY_KEYS } from "@/shared/constants";
import { useTranslation } from "@/shared/i18n";
import {
  createPublicTicketRoomSchema,
  type CreatePublicTicketRoomFormData,
} from "../schema";
import { useCreateGuestTicketRoom } from "../hooks";
import {
  GUEST_ACTIVE_TICKET_ROOM_KEY,
  GUEST_SUPPORT_NAME_KEY,
  ticketRoomService,
} from "../services";
import { createGuestTicketSocket } from "../socket";
import { TicketStatusBadge } from "./TicketStatusBadge";
import type {
  TicketAssignedEvent,
  TicketMessage,
  TicketMessageSender,
  TicketRoom,
  TicketRoomStatus,
  TicketStatusChangedEvent,
} from "../types";

/**
 * Widget chat hỗ trợ dành riêng cho Guest (chưa đăng nhập) ở HomePage, LoginPage, RegisterPage.
 * Sử dụng luồng /ticket-rooms/guest/* và Socket.IO Guest realtime (guest_join_room, guest_send_message, guest_typing).
 */
export function PublicSupportWidget() {
  const { tr } = useTranslation();
  const queryClient = useQueryClient();

  const [isOpen, setIsOpen] = useState(false);
  const [activeRoomId, setActiveRoomId] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem(GUEST_ACTIVE_TICKET_ROOM_KEY) || "";
  });
  const [guestName, setGuestName] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem(GUEST_SUPPORT_NAME_KEY) || "";
  });
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [messageInput, setMessageInput] = useState("");
  const [realtimeMessages, setRealtimeMessages] = useState<TicketMessage[]>([]);
  const [assignedAdminName, setAssignedAdminName] = useState<string>("");
  const [roomStatusOverride, setRoomStatusOverride] =
    useState<TicketRoomStatus | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const guestSocketRef = useRef<ReturnType<typeof createGuestTicketSocket> | null>(
    null
  );

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatePublicTicketRoomFormData>({
    resolver: zodResolver(createPublicTicketRoomSchema),
    defaultValues: {
      title: "",
      initialMessage: "",
      fullName: "",
      email: "",
      phoneNumber: "",
      website: "",
    },
  });

  const createGuestMutation = useCreateGuestTicketRoom({
    onSuccess: (result) => {
      reset();
      setRealtimeMessages(result?.initialMessage ? [result.initialMessage] : []);
      setRoomStatusOverride("open");
      setAssignedAdminName("");
      if (result?.room?.id) {
        setActiveRoomId(result.room.id);
      }
      if (typeof window !== "undefined") {
        setGuestName(localStorage.getItem(GUEST_SUPPORT_NAME_KEY) || "");
      }
    },
    onRateLimited: (retryAfter) => {
      setCooldownSeconds(retryAfter);
    },
  });

  // GET /ticket-rooms/guest/:ticketRoomId
  const { data: guestRoomDetail } = useQuery<TicketRoom>({
    queryKey: ["guest-ticket-room", activeRoomId],
    queryFn: () => ticketRoomService.getGuestRoom(activeRoomId),
    enabled: isOpen && Boolean(activeRoomId),
  });

  // GET /ticket-rooms/guest/:ticketRoomId/messages
  const {
    data: restMessages = [],
    isLoading: isLoadingMessages,
    isFetching: isFetchingMessages,
    refetch: refetchMessages,
  } = useQuery<TicketMessage[]>({
    queryKey: QUERY_KEYS.TICKET_ROOM_MESSAGES(activeRoomId, 1),
    queryFn: () =>
      ticketRoomService.getGuestMessages(activeRoomId, { page: 1, limit: 50 }),
    enabled: isOpen && Boolean(activeRoomId),
  });

  const messages = realtimeMessages.length > 0 ? realtimeMessages : restMessages;

  // Connect Guest Socket.IO when drawer is open and activeRoomId exists
  useEffect(() => {
    if (!isOpen || !activeRoomId) return;

    const socket = createGuestTicketSocket(activeRoomId, guestName);
    guestSocketRef.current = socket;

    const onConnect = () => {
      socket.emit("guest_join_room", {
        ticketRoomId: activeRoomId,
        guestName: guestName || undefined,
      });
    };

    const onHistoryChat = (payload: {
      ticketRoomId?: string;
      messages?: TicketMessage[];
      history_chat?: TicketMessage[];
    }) => {
      const list = payload?.messages || payload?.history_chat;
      if (Array.isArray(list)) {
        setRealtimeMessages(list);
      }
    };

    const onNewMessage = (msg: TicketMessage) => {
      if (!msg) return;
      setRealtimeMessages((prev) => {
        const base = prev.length > 0 ? prev : restMessages;
        if (base.some((m) => m.id === msg.id)) return base;
        return [...base, msg];
      });
    };

    const onTicketAssigned = (payload: TicketAssignedEvent) => {
      if (payload?.ticketRoomId === activeRoomId) {
        if (payload.assignedTo?.fullName) {
          setAssignedAdminName(payload.assignedTo.fullName);
        }
        setRoomStatusOverride("in_progress");
      }
    };

    const onStatusChanged = (payload: TicketStatusChangedEvent) => {
      if (payload?.ticketRoomId === activeRoomId) {
        setRoomStatusOverride(payload.status);
      }
    };

    socket.on("connect", onConnect);
    socket.on("history_chat", onHistoryChat);
    socket.on("new_message", onNewMessage);
    socket.on("ticket_assigned", onTicketAssigned);
    socket.on("ticket_status_changed", onStatusChanged);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("history_chat", onHistoryChat);
      socket.off("new_message", onNewMessage);
      socket.off("ticket_assigned", onTicketAssigned);
      socket.off("ticket_status_changed", onStatusChanged);
      socket.disconnect();
      guestSocketRef.current = null;
    };
  }, [isOpen, activeRoomId, guestName, restMessages]);

  useEffect(() => {
    if (isOpen && activeRoomId) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, activeRoomId, messages.length]);

  const sendGuestMessageMutation = useMutation({
    mutationFn: (content: string) =>
      ticketRoomService.sendGuestMessage(activeRoomId, {
        content,
        guestName: guestName || undefined,
        messageType: "text",
      }),
    onSuccess: (createdMsg) => {
      setMessageInput("");
      if (createdMsg?.id) {
        setRealtimeMessages((prev) => {
          const base = prev.length > 0 ? prev : restMessages;
          if (base.some((m) => m.id === createdMsg.id)) return base;
          return [...base, createdMsg];
        });
      }
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.TICKET_ROOM_MESSAGES(activeRoomId, 1),
      });
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          tr("Không thể gửi tin nhắn, vui lòng thử lại.", "Failed to send message.")
      );
    },
  });

  const closeGuestRoomMutation = useMutation({
    mutationFn: () => ticketRoomService.closeGuestRoom(activeRoomId),
    onSuccess: () => {
      setRoomStatusOverride("closed");
      toast.success(tr("Đã đóng phòng hỗ trợ.", "Support room closed."));
      queryClient.invalidateQueries({
        queryKey: ["guest-ticket-room", activeRoomId],
      });
    },
    onError: () => {
      toast.error(tr("Không thể đóng phòng hỗ trợ.", "Failed to close room."));
    },
  });

  const onCreateGuestTicket = (data: CreatePublicTicketRoomFormData) => {
    if (cooldownSeconds > 0 || createGuestMutation.isPending) return;
    createGuestMutation.mutate({
      title: data.title,
      initialMessage: data.initialMessage,
      fullName: data.fullName || undefined,
      email: data.email || undefined,
      phoneNumber: data.phoneNumber || undefined,
      website: "",
    });
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const content = messageInput.trim();
    if (!content || !activeRoomId || sendGuestMessageMutation.isPending) {
      return;
    }

    const socket = guestSocketRef.current;
    if (socket?.connected) {
      socket.emit("guest_send_message", {
        ticketRoomId: activeRoomId,
        content,
        guestName: guestName || undefined,
        messageType: "text",
      });
      setMessageInput("");
      return;
    }

    sendGuestMessageMutation.mutate(content);
  };

  const handleStartNewTicket = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(GUEST_ACTIVE_TICKET_ROOM_KEY);
    }
    setActiveRoomId("");
    setRealtimeMessages([]);
    setRoomStatusOverride(null);
    setAssignedAdminName("");
  };

  const currentStatus: TicketRoomStatus =
    roomStatusOverride || guestRoomDetail?.status || "open";
  const isClosed = currentStatus === "closed";
  const effectiveAdminName =
    assignedAdminName ||
    (guestRoomDetail?.admin as { fullName?: string } | undefined)?.fullName ||
    (guestRoomDetail?.assignedAdmin as { fullName?: string } | undefined)
      ?.fullName ||
    "";

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <div className="w-[calc(100vw-2.5rem)] sm:w-[390px] rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border/70 bg-primary/5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <LifeBuoy className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-foreground truncate">
                    {activeRoomId
                      ? guestRoomDetail?.title ||
                        tr("Phòng chat hỗ trợ", "Live Support Room")
                      : tr("Hỗ trợ trực tuyến (Guest)", "Guest Support")}
                  </h3>
                  {activeRoomId && <TicketStatusBadge status={currentStatus} />}
                </div>
                <p className="text-[10px] text-muted-foreground truncate">
                  {activeRoomId
                    ? effectiveAdminName
                      ? `${tr("Phụ trách", "Admin")}: ${effectiveAdminName}`
                      : tr("Đang chờ Admin tiếp nhận...", "Waiting for Admin...")
                    : tr(
                        "Nhắn tin với Admin không cần đăng nhập",
                        "Chat with Admin without signing in"
                      )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {activeRoomId && (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => refetchMessages()}
                    disabled={isFetchingMessages}
                    className="size-7 rounded-lg"
                    title={tr("Làm mới tin nhắn", "Refresh messages")}
                  >
                    <RefreshCw
                      className={`size-3.5 ${isFetchingMessages ? "animate-spin" : ""}`}
                    />
                  </Button>
                  {!isClosed && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => closeGuestRoomMutation.mutate()}
                      disabled={closeGuestRoomMutation.isPending}
                      className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                      title={tr("Đóng phòng hỗ trợ", "Close support room")}
                    >
                      <Lock className="size-3.5" />
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleStartNewTicket}
                    className="size-7 rounded-lg"
                    title={tr("Tạo yêu cầu hỗ trợ mới", "Start new ticket")}
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="size-7 rounded-lg"
                title={tr("Thu gọn", "Minimize")}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          {/* Body */}
          {activeRoomId ? (
            <div className="flex flex-col h-[390px]">
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-muted/20">
                {isLoadingMessages && messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-muted-foreground gap-2">
                    <Loader2 className="size-4 animate-spin text-primary" />
                    <span>{tr("Đang tải tin nhắn...", "Loading messages...")}</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-xs text-muted-foreground px-4">
                    {tr(
                      "Yêu cầu hỗ trợ đã được gửi. Admin sẽ phản hồi sớm nhất!",
                      "Support request sent. An Admin will reply shortly!"
                    )}
                  </div>
                ) : (
                  messages.map((msg) => {
                    const sender = msg.sender as TicketMessageSender | undefined;
                    const senderRole =
                      typeof sender?.role === "string"
                        ? sender.role
                        : sender?.role?.name || "";
                    const isAdminSender = Boolean(
                      senderRole.toLowerCase().includes("admin") ||
                        (sender?.id &&
                          guestRoomDetail?.admin?.id &&
                          String(sender.id) === String(guestRoomDetail.admin.id))
                    );
                    const senderLabel =
                      sender?.fullName ||
                      (isAdminSender
                        ? "System Admin"
                        : guestName || tr("Bạn (Khách)", "You (Guest)"));

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isAdminSender ? "items-start" : "items-end"
                        }`}
                      >
                        <span className="text-[10px] text-muted-foreground mb-1 px-1">
                          {senderLabel}
                        </span>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                            isAdminSender
                              ? "bg-muted text-foreground rounded-tl-sm"
                              : "bg-primary text-primary-foreground rounded-tr-sm"
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {isClosed ? (
                <div className="p-3 border-t border-border/70 bg-muted/40 text-center text-[11px] text-muted-foreground flex items-center justify-between gap-2">
                  <span>
                    {tr("Phòng hỗ trợ đã đóng.", "This support room is closed.")}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleStartNewTicket}
                    className="h-7 text-[11px] rounded-lg"
                  >
                    {tr("Mở yêu cầu mới", "New Ticket")}
                  </Button>
                </div>
              ) : (
                <form
                  onSubmit={handleSendChatMessage}
                  className="p-2.5 border-t border-border/70 bg-card flex items-center gap-2"
                >
                  <Input
                    value={messageInput}
                    onChange={(e) => {
                      setMessageInput(e.target.value);
                      guestSocketRef.current?.emit("guest_typing", {
                        ticketRoomId: activeRoomId,
                        isTyping: e.target.value.trim().length > 0,
                        guestName: guestName || undefined,
                      });
                    }}
                    placeholder={tr("Nhập tin nhắn...", "Type a message...")}
                    className="h-9 text-xs rounded-xl flex-1"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={
                      !messageInput.trim() || sendGuestMessageMutation.isPending
                    }
                    className="size-9 rounded-xl shrink-0"
                  >
                    {sendGuestMessageMutation.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Send className="size-3.5" />
                    )}
                  </Button>
                </form>
              )}
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onCreateGuestTicket)}
              className="p-4 space-y-3 max-h-[72vh] overflow-y-auto"
            >
              {/* Honeypot chống bot */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{ display: "none" }}
                {...register("website")}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-[11px]">
                    {tr("Họ và tên", "Full Name")}{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    {...register("fullName")}
                    placeholder={tr("Nguyễn Văn A", "John Doe")}
                    className="h-8 text-xs rounded-xl"
                  />
                  {errors.fullName && (
                    <p className="text-[10px] text-destructive">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">
                    {tr("Số điện thoại", "Phone")}
                  </Label>
                  <Input
                    {...register("phoneNumber")}
                    placeholder="0901234567"
                    className="h-8 text-xs rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">
                  {tr("Email liên hệ", "Email")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="email"
                  {...register("email")}
                  placeholder="email@example.com"
                  className="h-8 text-xs rounded-xl"
                />
                {errors.email && (
                  <p className="text-[10px] text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">
                  {tr("Tiêu đề", "Subject")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  {...register("title")}
                  placeholder={tr(
                    "Vấn đề cần hỗ trợ (5–200 ký tự)...",
                    "Issue summary (5–200 chars)..."
                  )}
                  className="h-8 text-xs rounded-xl"
                />
                {errors.title && (
                  <p className="text-[10px] text-destructive">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">
                  {tr("Nội dung", "Message")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <textarea
                  {...register("initialMessage")}
                  rows={3}
                  placeholder={tr(
                    "Nhập nội dung cần Admin hỗ trợ...",
                    "Describe what you need help with..."
                  )}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring"
                />
                {errors.initialMessage && (
                  <p className="text-[10px] text-destructive">
                    {errors.initialMessage.message}
                  </p>
                )}
              </div>

              {cooldownSeconds > 0 && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                  <Clock className="size-3.5 shrink-0" />
                  <span>
                    {tr(
                      `Vui lòng chờ ${cooldownSeconds}s trước khi gửi lại.`,
                      `Please wait ${cooldownSeconds}s before retrying.`
                    )}
                  </span>
                </div>
              )}

              <Button
                type="submit"
                size="sm"
                disabled={createGuestMutation.isPending || cooldownSeconds > 0}
                className="w-full h-9 rounded-xl text-xs gap-1.5"
              >
                {createGuestMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Send className="size-3.5" />
                )}
                <span>
                  {cooldownSeconds > 0
                    ? `${tr("Chờ", "Wait")} ${cooldownSeconds}s`
                    : tr("Bắt đầu chat hỗ trợ", "Start Support Chat")}
                </span>
              </Button>
            </form>
          )}
        </div>
      )}

      {/* Floating Toggle Button */}
      <Button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="h-12 rounded-full px-4 shadow-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2 cursor-pointer"
      >
        {isOpen ? (
          <X className="size-4" />
        ) : (
          <MessageCircle className="size-4" />
        )}
        <span className="text-xs font-bold">
          {activeRoomId
            ? tr("Chat hỗ trợ", "Support Chat")
            : tr("Hỗ trợ trực tuyến", "Live Support")}
        </span>
      </Button>
    </div>
  );
}
