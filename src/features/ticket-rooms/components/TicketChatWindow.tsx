import { useState, useRef, useEffect } from "react";
import {
  Send,
  UserCheck,
  CheckCircle2,
  Lock,
  RotateCcw,
  Clock,
  Paperclip,
  Copy,
  Check,
  ShieldCheck,
  User as UserIcon,
  ChevronUp,
  FileText,
  X,
  Users,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { Input } from "@/shared/components/ui/input";
import { TicketStatusBadge } from "./TicketStatusBadge";
import { AssignAdminModal } from "./AssignAdminModal";
import { useTicketRoomChat, useUpdateTicketRoomStatus } from "../hooks";
import { getTicketRecipientMeta } from "../utils";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import type { TicketMessageSender, TicketRoom, TicketRoomStatus } from "../types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useTranslation } from "@/shared/i18n";

interface TicketChatWindowProps {
  room: TicketRoom;
  onRefreshRoom?: () => void;
}

export function TicketChatWindow({
  room,
  onRefreshRoom,
}: TicketChatWindowProps) {
  const { tr, isEnglish } = useTranslation();
  const { user, role } = useAuthStore();
  const storedUserId = useAuthStore((state) => state.userId);
  const currentUserId = user?.id || storedUserId;
  const isAdmin = isSystemAdmin(user?.role || role);

  const [inputText, setInputText] = useState("");
  const [copiedId, setCopiedId] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [attachStorageId, setAttachStorageId] = useState("");
  const [showAttachInput, setShowAttachInput] = useState(false);

  const roomWrapper = room as unknown as {
    ticketRoom?: typeof room & { _id?: string };
    room?: typeof room & { _id?: string };
    _id?: string;
  };
  const targetRoom = roomWrapper?.ticketRoom || roomWrapper?.room || room;
  const roomId = targetRoom?.id || (targetRoom as { _id?: string })?._id || "";
  const roomTitle = targetRoom?.title || tr("Phòng hỗ trợ", "Support Room");
  const roomStatus = (targetRoom?.status || "open") as TicketRoomStatus;
  const roomCreatedAt = targetRoom?.createdAt;
  const recipientMeta = getTicketRecipientMeta(targetRoom);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Chat hook
  const {
    messages,
    isLoadingHistory,
    sendMessage,
    handleTypingInput,
    activeTypingNames,
    loadMoreMessages,
    hasMore,
    isLoadingMore,
  } = useTicketRoomChat({
    ticketRoomId: roomId,
    onStatusChanged: () => {
      onRefreshRoom?.();
    },
    onTicketAssigned: () => {
      onRefreshRoom?.();
    },
  });

  const updateStatusMutation = useUpdateTicketRoomStatus({
    onSuccess: () => {
      onRefreshRoom?.();
    },
  });

  // Auto scroll to bottom on new message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, activeTypingNames]);

  const handleSend = () => {
    if (!inputText.trim() || !roomId) return;
    sendMessage(inputText.trim(), {
      messageType: attachStorageId.trim() ? "file" : "text",
      storageObjectId: attachStorageId.trim() || null,
    });
    setInputText("");
    setAttachStorageId("");
    setShowAttachInput(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopyId = () => {
    if (!roomId) return;
    navigator.clipboard.writeText(String(roomId));
    setCopiedId(true);
    toast.success(tr("Đã sao chép ID ticket vào clipboard", "Ticket ID copied to clipboard"));
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleStatusChange = (newStatus: TicketRoomStatus) => {
    if (!roomId) return;
    updateStatusMutation.mutate({
      id: roomId,
      data: { status: newStatus },
    });
  };

  const isClosed = roomStatus === "closed";

  const formattedDate =
    roomCreatedAt && !isNaN(new Date(roomCreatedAt).getTime())
      ? new Date(roomCreatedAt).toLocaleString(isEnglish ? "en-GB" : "vi-VN")
      : "";

  return (
    <div className="flex h-full w-full flex-col bg-background">
      {/* 1. Header */}
      <div className="flex items-center justify-between px-6 py-3.5 border-b border-border bg-card/40 backdrop-blur-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-foreground truncate max-w-md">
                {roomTitle}
              </h2>
              <TicketStatusBadge status={roomStatus} />
            </div>

            <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
              {roomId && (
                <span className="font-mono flex items-center gap-1">
                  ID: {String(roomId).slice(0, 8)}...
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="hover:text-foreground inline-flex items-center"
                    title={tr("Sao chép toàn bộ ID", "Copy full ID")}
                  >
                    {copiedId ? (
                      <Check className="size-3 text-emerald-500" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                  </button>
                </span>
              )}
              {roomId && formattedDate && <span>•</span>}
              {formattedDate && (
                <span className="flex items-center gap-1">
                  <Clock className="size-3" />
                  {formattedDate}
                </span>
              )}
              <span>•</span>
              {recipientMeta?.recipientMode === "workspace" ? (
                <span className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                  <Users className="size-3" />
                  <span>
                    {recipientMeta.recipientName || tr("Thành viên", "Member")}
                    {recipientMeta.workspaceName
                      ? ` (${recipientMeta.workspaceName})`
                      : ""}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  <ShieldCheck className="size-3" />
                  <span>
                    {(targetRoom?.assignedAdmin as { fullName?: string } | undefined)?.fullName ||
                      (targetRoom?.admin as { fullName?: string } | undefined)?.fullName ||
                      recipientMeta?.recipientName ||
                      tr("Quản trị viên (Hỗ trợ sự cố)", "Admin (Incident Support)")}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Chọn / đổi người nhận (System Admin hoặc Thành viên cùng Workspace) */}
          {!isClosed && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAssignModalOpen(true)}
              className="h-8 text-xs gap-1.5"
            >
              <UserCheck className="size-3.5 text-primary" />
              <span>
                {recipientMeta?.recipientMode === "workspace"
                  ? `${tr("Người nhận", "Recipient")}: ${recipientMeta.recipientName || tr("Thành viên", "Member")}`
                  : targetRoom?.assignedAdmin
                  ? `${tr("Phụ trách", "Assignee")}: ${(targetRoom.assignedAdmin as { fullName?: string }).fullName || "Admin"}`
                  : isAdmin
                  ? tr("Phân công xử lý", "Assign Handler")
                  : tr("Đổi người nhận", "Change Recipient")}
              </span>
            </Button>
          )}

          {/* Status Changer Actions */}
          {isAdmin ? (
            <select
              value={roomStatus}
              onChange={(e) =>
                handleStatusChange(e.target.value as TicketRoomStatus)
              }
              disabled={updateStatusMutation.isPending}
              className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-semibold shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="open">{tr("Mở mới", "Open")}</option>
              <option value="in_progress">{tr("Đang xử lý", "In Progress")}</option>
              <option value="resolved">{tr("Đã giải quyết", "Resolved")}</option>
              <option value="closed">{tr("Đã đóng", "Closed")}</option>
            </select>
          ) : (
            // Customer: chỉ có quyền đóng ticket khi chưa đóng
            !isClosed && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("closed")}
                disabled={updateStatusMutation.isPending}
                className="h-8 text-xs gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
              >
                <Lock className="size-3.5" />
                {tr("Đóng ticket", "Close Ticket")}
              </Button>
            )
          )}
        </div>
      </div>

      {/* 2. Initial Message / Context Banner */}
      {targetRoom?.initialMessage && (
        <div className="px-6 py-2.5 bg-muted/40 border-b border-border/80 flex items-start justify-between gap-4 text-xs">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
              {tr("Yêu cầu ban đầu của khách hàng:", "Initial customer request:")}
            </span>
            <p className="text-foreground italic">{targetRoom.initialMessage}</p>
          </div>
          {targetRoom.storageObjectId && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-background border border-border text-[11px] font-mono shrink-0">
              <Paperclip className="size-3 text-primary" />
              <span className="truncate max-w-[150px]">
                {targetRoom.storageObjectId}
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3. Messages List Area */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {/* Load More Button if hasMore */}
        {hasMore && messages.length >= 20 && (
          <div className="flex justify-center pb-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={loadMoreMessages}
              disabled={isLoadingMore}
              className="h-7 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
            >
              <ChevronUp className="size-3" />
              {isLoadingMore ? tr("Đang tải thêm...", "Loading more...") : tr("Tải thêm tin nhắn cũ", "Load older messages")}
            </Button>
          </div>
        )}

        {isLoadingHistory ? (
          <div className="flex flex-col items-center justify-center h-full text-xs text-muted-foreground space-y-2">
            <div className="size-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <p>{tr("Đang tải lịch sử hội thoại...", "Loading conversation history...")}</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-xs text-muted-foreground space-y-2">
            <div className="size-10 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
              <Clock className="size-5" />
            </div>
            <p className="font-semibold text-foreground text-sm">
              {tr("Chưa có tin nhắn trong phòng này", "No messages in this room yet")}
            </p>
            <p className="max-w-xs text-[11px]">
              {tr("Gửi tin nhắn bên dưới để bắt đầu trao đổi với bộ phận hỗ trợ kỹ thuật.", "Send a message below to start chatting with technical support.")}
            </p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const senderObj = msg.sender as TicketMessageSender | undefined;
            const senderId = senderObj?.id || msg.senderId;
            const senderEmail = senderObj?.email;

            const isMe =
              (Boolean(senderId) &&
                (String(senderId) === String(currentUserId) ||
                  String(senderId) === String(user?.id))) ||
              (Boolean(senderEmail) &&
                Boolean(user?.email) &&
                Boolean(senderEmail) &&
                senderEmail!.toLowerCase() === user!.email!.toLowerCase());

            const senderName =
              senderObj?.fullName || senderObj?.email || (isMe ? tr("Bạn", "You") : tr("Hỗ trợ viên", "Support Agent"));
            const senderRole =
              typeof senderObj?.role === "string"
                ? senderObj.role
                : senderObj?.role?.name;
            const isMsgAdmin = isSystemAdmin(senderRole);

            const timeStr = msg.createdAt
              ? new Date(msg.createdAt).toLocaleTimeString(isEnglish ? "en-GB" : "vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";

            return (
              <div
                key={msg.id || index}
                className={cn(
                  "flex items-end gap-2.5 max-w-[80%]",
                  isMe ? "ml-auto flex-row-reverse" : "mr-auto flex-row"
                )}
              >
                {/* Avatar */}
                <Avatar className="size-7 shrink-0 border border-border">
                  <AvatarImage src={senderObj?.profilePicture} alt={senderName} />
                  <AvatarFallback
                    className={cn(
                      "text-[10px] font-bold",
                      isMe
                        ? "bg-primary text-primary-foreground"
                        : isMsgAdmin
                        ? "bg-amber-500/10 text-amber-600"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {isMsgAdmin ? (
                      <ShieldCheck className="size-3.5" />
                    ) : (
                      <UserIcon className="size-3.5" />
                    )}
                  </AvatarFallback>
                </Avatar>

                {/* Message Bubble */}
                <div
                  className={cn(
                    "flex flex-col space-y-1",
                    isMe ? "items-end" : "items-start"
                  )}
                >
                  <div className="flex items-center gap-1.5 px-1 text-[10px] text-muted-foreground">
                    <span className="font-semibold">{senderName}</span>
                    {isMsgAdmin && (
                      <span className="rounded bg-primary/10 px-1 py-0.2 text-[9px] font-bold text-primary">
                        {tr("Quản trị viên", "Admin")}
                      </span>
                    )}
                    <span>•</span>
                    <span>{timeStr}</span>
                  </div>

                  <div
                    className={cn(
                      "rounded-2xl px-4 py-2.5 text-xs shadow-xs break-words max-w-full leading-relaxed space-y-1.5",
                      isMe
                        ? "bg-primary text-primary-foreground rounded-br-xs font-normal"
                        : "bg-muted/70 text-foreground border border-border/60 rounded-bl-xs"
                    )}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>

                    {/* File Attachment Card if message has storageObject */}
                    {(msg.storageObject || msg.storageObjectId) && (
                      <div
                        className={cn(
                          "flex items-center gap-2 p-2 rounded-lg text-[11px] font-mono",
                          isMe
                            ? "bg-black/15 text-primary-foreground border border-white/20"
                            : "bg-background text-foreground border border-border"
                        )}
                      >
                        <FileText className="size-3.5 shrink-0" />
                        <span className="truncate max-w-[200px]">
                          {msg.storageObject?.originalFileName ||
                            msg.storageObjectId}
                        </span>
                        {msg.storageObject?.downloadUrl && (
                          <a
                            href={msg.storageObject.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline font-bold text-[10px] ml-auto"
                          >
                            {tr("Tải về", "Download")}
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Read / Sent status */}
                  {isMe && (
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground/80 px-1 select-none">
                      {msg.isRead ? (
                        <>
                          <CheckCircle2 className="size-2.5 text-emerald-500" />
                          <span className="text-emerald-600 font-medium">{tr("Đã xem", "Seen")}</span>
                        </>
                      ) : (
                        <>
                          <Check className="size-2.5 text-muted-foreground" />
                          <span>{tr("Đã gửi", "Sent")}</span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* 4. Typing indicator */}
        {activeTypingNames.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground italic px-2 animate-pulse">
            <div className="flex gap-1">
              <span className="size-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]"></span>
              <span className="size-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]"></span>
              <span className="size-1.5 rounded-full bg-primary animate-bounce"></span>
            </div>
            <span>{activeTypingNames.join(", ")} {tr("đang soạn tin...", "is typing...")}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 5. Input Area or Closed Banner */}
      <div className="p-4 border-t border-border bg-card/60">
        {isClosed ? (
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Lock className="size-4 text-muted-foreground" />
              <span>{tr("Phòng hỗ trợ này đã được đóng lại.", "This support room has been closed.")}</span>
            </div>
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("open")}
                disabled={updateStatusMutation.isPending}
                className="h-7 text-xs gap-1.5"
              >
                <RotateCcw className="size-3" />
                {tr("Mở lại ticket", "Reopen Ticket")}
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Attachment preview / input */}
            {showAttachInput && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 border border-border text-xs">
                <Paperclip className="size-3.5 text-primary shrink-0" />
                <Input
                  placeholder={tr("Nhập Storage Object UUID đính kèm...", "Enter attached Storage Object UUID...")}
                  value={attachStorageId}
                  onChange={(e) => setAttachStorageId(e.target.value)}
                  className="h-7 text-xs font-mono bg-background"
                />
                <button
                  type="button"
                  onClick={() => {
                    setAttachStorageId("");
                    setShowAttachInput(false);
                  }}
                  className="p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setShowAttachInput((prev) => !prev)}
                className="size-9 shrink-0 rounded-xl"
                title={tr("Đính kèm file (Storage Object ID)", "Attach file (Storage Object ID)")}
              >
                <Paperclip className="size-4 text-muted-foreground" />
              </Button>

              <div className="relative flex-1">
                <textarea
                  rows={2}
                  value={inputText}
                  onChange={(e) => {
                    setInputText(e.target.value);
                    handleTypingInput();
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={tr("Nhập tin nhắn... (Nhấn Enter để gửi, Shift+Enter để xuống dòng)", "Type a message... (Press Enter to send, Shift+Enter for new line)")}
                  className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-xs shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <Button
                type="button"
                onClick={handleSend}
                disabled={!inputText.trim()}
                className="h-9 px-4 gap-1.5 text-xs font-semibold shrink-0 rounded-xl"
              >
                <Send className="size-3.5" />
                {tr("Gửi", "Send")}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Assign Modal for Admin */}
      <AssignAdminModal
        open={isAssignModalOpen}
        onOpenChange={setIsAssignModalOpen}
        ticketRoomId={roomId}
        currentAdminId={targetRoom?.assignedAdminId}
        onSuccess={onRefreshRoom}
      />
    </div>
  );
}
