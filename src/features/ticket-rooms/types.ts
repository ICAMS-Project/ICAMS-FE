import type { User } from "@/features/users/types";
import type { CurrentUser } from "@/features/auth/types";

export type TicketRoomStatus = "open" | "in_progress" | "resolved" | "closed";

export type TicketMessageType = "text" | "image" | "file" | "audio";

export interface TicketStorageObject {
  id: string | number;
  bucketName?: string;
  objectKey?: string;
  originalFileName?: string;
  fileType?: string;
  fileSize?: number;
  createdAt?: string;
  downloadUrl?: string | null;
  url?: string | null;
  fileUrl?: string | null;
}

export interface TicketMessageSender {
  id: string;
  fullName?: string;
  email?: string;
  profilePicture?: string;
  role?: {
    name?: string;
    [key: string]: unknown;
  } | string;
}

export interface TicketMessage {
  id: string;
  ticketRoomId: string;
  senderId?: string;
  content: string;
  messageType?: TicketMessageType;
  storageObjectId?: string | null;
  storageObject?: TicketStorageObject | null;
  createdAt: string;
  updatedAt?: string;
  isRead?: boolean;
  sender?: TicketMessageSender | CurrentUser | User;
}

export interface TicketRoomCustomer {
  id: string;
  fullName?: string;
  email?: string;
  profilePicture?: string;
}

export interface TicketRoom {
  id: string;
  title: string;
  status: TicketRoomStatus;
  createdAt: string;
  updatedAt?: string;
  closedAt?: string | null;
  creatorId?: string;
  creator?: CurrentUser | User | TicketRoomCustomer;
  customer?: TicketRoomCustomer;
  assignedAdminId?: string | null;
  assignedAdmin?: CurrentUser | User | null;
  admin?: TicketRoomCustomer | CurrentUser | User | null;
  storageObjectId?: string | null;
  storageObject?: TicketStorageObject | null;
  initialMessage?: string;
  messages?: TicketMessage[];
  lastMessage?: TicketMessage | null;
  unreadCount?: number;
}

export type TicketRoomListResponse = TicketRoom[];

// ─── API DTOs ───────────────────────────────────────────────────────────
export interface GetTicketRoomsQueryParams {
  status?: TicketRoomStatus | string;
  page?: number;
  limit?: number;
}

export interface CreatePublicTicketRoomDto {
  title: string;
  initialMessage: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  storageObjectId?: string;
  website?: string;
}

export interface AntiSpamProtectionInfo {
  cooldownSeconds: number;
  maxPer15Minutes: number;
  maxPer24Hours: number;
  maxOpenTickets: number;
}

export interface CreatePublicTicketRoomResponse {
  success: boolean;
  message?: string;
  antiSpamProtection?: AntiSpamProtectionInfo;
  room: TicketRoom;
  initialMessage?: TicketMessage;
}

export interface TicketAssignedEvent {
  ticketRoomId: string;
  assignedTo?: {
    id: string;
    fullName?: string;
    email?: string;
    role?: string;
  } | null;
  assignedBy?: string;
}

export interface CreateTicketRoomDto {
  title: string;
  initialMessage?: string;
  storageObjectId?: string;
}

export interface AssignTicketRoomDto {
  adminId: string;
}

export interface UpdateTicketRoomStatusDto {
  status: TicketRoomStatus;
}

export interface GetTicketMessagesQueryParams {
  page?: number;
  limit?: number;
}

export interface SendTicketMessageDto {
  content: string;
  messageType?: TicketMessageType;
  storageObjectId?: string | null;
}

export interface SendGuestTicketMessageDto extends SendTicketMessageDto {
  guestName?: string;
}

export interface TicketMessagesResponse {
  data?: TicketMessage[];
  messages?: TicketMessage[];
  history_chat?: TicketMessage[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

// ─── Realtime Notification Types (Guide Section 5) ─────────────────────
export type NotificationType =
  | "chat_message"
  | "support_ticket"
  | "workspace_invite"
  | "meeting_invite"
  | "upload_completed"
  | "analyze_completed"
  | "summary_completed";

export interface RealtimeNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  meetingInformation?: {
    id: string;
  };
  user?: {
    id: string;
  };
  ticketRoom?: {
    id: string;
    title?: string;
    status?: TicketRoomStatus;
  };
}

// ─── Socket Types ───────────────────────────────────────────────────────
export interface JoinRoomPayload {
  ticketRoomId: string;
}

export interface JoinRoomAck {
  status?: string;
  ticketRoomId?: string;
  roomStatus?: TicketRoomStatus;
  history_chat?: TicketMessage[];
  messages?: TicketMessage[];
  [key: string]: unknown;
}

export interface LeaveRoomPayload {
  ticketRoomId: string;
}

export interface SendMessagePayload {
  ticketRoomId: string;
  content: string;
  messageType?: TicketMessageType;
  storageObjectId?: string | null;
}

export interface TypingPayload {
  ticketRoomId: string;
  isTyping: boolean;
}

export interface MarkReadPayload {
  ticketRoomId: string;
}

export interface HistoryChatResponse {
  ticketRoomId?: string;
  history_chat?: TicketMessage[];
  messages?: TicketMessage[];
}

export interface UserPresenceEvent {
  ticketRoomId: string;
  userId: string;
  user?: Partial<User>;
}

export interface UserTypingEvent {
  ticketRoomId: string;
  userId: string;
  fullName?: string;
  isTyping: boolean;
  user?: Partial<User>;
}

export interface MessagesReadEvent {
  ticketRoomId: string;
  readBy?: string;
  userId?: string;
  readAt?: string;
}

export interface NewTicketRoomEvent {
  ticketRoom: TicketRoom;
  initialMessage?: TicketMessage | string;
}

export interface NewTicketMessageEvent {
  ticketRoomId: string;
  message: TicketMessage;
  ticketRoom?: TicketRoom;
}

export interface TicketStatusChangedEvent {
  ticketRoomId: string;
  status: TicketRoomStatus;
  updatedBy?: string;
}
