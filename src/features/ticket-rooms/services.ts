import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  TicketRoom,
  TicketRoomListResponse,
  TicketRoomStatus,
  GetTicketRoomsQueryParams,
  CreateTicketRoomDto,
  CreatePublicTicketRoomDto,
  CreatePublicTicketRoomResponse,
  AssignTicketRoomDto,
  UpdateTicketRoomStatusDto,
  TicketMessage,
  GetTicketMessagesQueryParams,
  SendTicketMessageDto,
  SendGuestTicketMessageDto,
} from "./types";

export const GUEST_ACTIVE_TICKET_ROOM_KEY = "guest_active_ticket_room_id";
export const GUEST_SUPPORT_NAME_KEY = "guest_support_name";

export const ticketRoomService = {
  // GET /ticket-rooms - Lấy danh sách các phòng hỗ trợ (System Admin: xem tất cả, Customer: xem của bản thân; hỗ trợ lọc theo status & phân trang)
  async getAll(
    statusOrParams?: TicketRoomStatus | string | GetTicketRoomsQueryParams
  ): Promise<TicketRoomListResponse> {
    const params: GetTicketRoomsQueryParams | undefined =
      typeof statusOrParams === "string"
        ? statusOrParams
          ? { status: statusOrParams }
          : undefined
        : statusOrParams;
    const response = (await apiClient.get<TicketRoomListResponse>(
      API_ENDPOINTS.TICKET_ROOMS.BASE,
      {
        params,
      }
    )) as unknown as
      | TicketRoom[]
      | {
          ticketRooms?: unknown[];
          rooms?: unknown[];
          tickets?: unknown[];
          data?: unknown[];
        };
    const resObj = response as {
      ticketRooms?: unknown[];
      rooms?: unknown[];
      tickets?: unknown[];
      data?: unknown[];
    };
    const list = Array.isArray(response)
      ? response
      : resObj?.ticketRooms || resObj?.rooms || resObj?.tickets || resObj?.data || [];
    return (list as Array<{ ticketRoom?: TicketRoom; room?: TicketRoom } & TicketRoom>).map(
      (item) => item?.ticketRoom || item?.room || item
    );
  },

  // GET /ticket-rooms/{id} - Lấy thông tin chi tiết một phòng hỗ trợ
  async getById(id: string): Promise<TicketRoom> {
    const response = (await apiClient.get<TicketRoom>(
      API_ENDPOINTS.TICKET_ROOMS.BY_ID(id)
    )) as unknown as { ticketRoom?: TicketRoom; room?: TicketRoom; ticket?: TicketRoom };
    return (response?.ticketRoom || response?.room || response?.ticket || response) as TicketRoom;
  },

  // POST /ticket-rooms - Mở một phòng yêu cầu hỗ trợ mới (Ticket Room)
  async create(data: CreateTicketRoomDto): Promise<TicketRoom> {
    const response = (await apiClient.post<TicketRoom>(
      API_ENDPOINTS.TICKET_ROOMS.BASE,
      data
    )) as unknown as { ticketRoom?: TicketRoom; room?: TicketRoom; ticket?: TicketRoom };
    return (response?.ticketRoom || response?.room || response?.ticket || response) as TicketRoom;
  },

  // POST /ticket-rooms/public - Mở phòng hỗ trợ công khai (Có chống Spam & Honeypot)
  async createPublic(
    data: CreatePublicTicketRoomDto
  ): Promise<CreatePublicTicketRoomResponse> {
    const response = (await apiClient.post<CreatePublicTicketRoomResponse>(
      API_ENDPOINTS.TICKET_ROOMS.PUBLIC,
      {
        ...data,
        website: "",
      }
    )) as unknown as CreatePublicTicketRoomResponse;
    if (response?.room?.id && typeof window !== "undefined") {
      localStorage.setItem(GUEST_ACTIVE_TICKET_ROOM_KEY, response.room.id);
    }
    return response;
  },

  // PATCH /ticket-rooms/{id}/assign - Phân công System Admin xử lý ticket (Chỉ System Admin)
  async assignAdmin(
    id: string,
    data: AssignTicketRoomDto
  ): Promise<TicketRoom> {
    const response = (await apiClient.patch<TicketRoom>(
      API_ENDPOINTS.TICKET_ROOMS.ASSIGN(id),
      data
    )) as unknown as { ticketRoom?: TicketRoom; room?: TicketRoom; ticket?: TicketRoom };
    return (response?.ticketRoom || response?.room || response?.ticket || response) as TicketRoom;
  },

  // PATCH /ticket-rooms/{id}/status - Cập nhật trạng thái phòng hỗ trợ (open, in_progress, resolved, closed)
  async updateStatus(
    id: string,
    data: UpdateTicketRoomStatusDto
  ): Promise<TicketRoom> {
    const response = (await apiClient.patch<TicketRoom>(
      API_ENDPOINTS.TICKET_ROOMS.STATUS(id),
      data
    )) as unknown as { ticketRoom?: TicketRoom; room?: TicketRoom; ticket?: TicketRoom };
    return (response?.ticketRoom || response?.room || response?.ticket || response) as TicketRoom;
  },

  // ─── Chat Messages REST API (Dự phòng và bổ trợ WebSocket) ──────────

  // GET /ticket-rooms/{ticketRoomId}/messages - Lấy danh sách tin nhắn trong phòng hỗ trợ (phân trang, tăng dần theo thời gian)
  async getMessages(
    ticketRoomId: string,
    params?: GetTicketMessagesQueryParams
  ): Promise<TicketMessage[]> {
    const response = (await apiClient.get(
      API_ENDPOINTS.TICKET_ROOMS.MESSAGES(ticketRoomId),
      {
        params: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 50,
        },
      }
    )) as unknown as
      | TicketMessage[]
      | { messages?: TicketMessage[]; history_chat?: TicketMessage[]; data?: TicketMessage[] };
    if (Array.isArray(response)) {
      return response;
    }
    return response?.messages || response?.history_chat || response?.data || [];
  },

  // POST /ticket-rooms/{ticketRoomId}/messages - Gửi tin nhắn qua REST API (Dự phòng cho WebSocket)
  async sendMessage(
    ticketRoomId: string,
    data: SendTicketMessageDto
  ): Promise<TicketMessage> {
    const response = await apiClient.post<TicketMessage>(
      API_ENDPOINTS.TICKET_ROOMS.MESSAGES(ticketRoomId),
      {
        content: data.content,
        messageType: data.messageType || "text",
        storageObjectId: data.storageObjectId || null,
      }
    );
    return response as unknown as TicketMessage;
  },

  // PATCH /ticket-rooms/{ticketRoomId}/messages/read - Đánh dấu tất cả tin nhắn trong phòng là đã đọc
  async markMessagesRead(ticketRoomId: string): Promise<unknown> {
    const response = await apiClient.patch(
      API_ENDPOINTS.TICKET_ROOMS.MESSAGES_READ(ticketRoomId)
    );
    return response;
  },

  // ─── Guest Flow REST APIs (@Public() - Không cần JWT Token) ──────────────

  // POST /ticket-rooms/guest - Guest mở phòng yêu cầu hỗ trợ mới
  async createGuest(
    data: CreatePublicTicketRoomDto
  ): Promise<CreatePublicTicketRoomResponse> {
    const response = (await apiClient.post<CreatePublicTicketRoomResponse>(
      API_ENDPOINTS.TICKET_ROOMS.GUEST,
      {
        ...data,
        website: "",
      }
    )) as unknown as CreatePublicTicketRoomResponse;
    if (typeof window !== "undefined") {
      if (response?.room?.id) {
        localStorage.setItem(GUEST_ACTIVE_TICKET_ROOM_KEY, response.room.id);
      }
      if (data.fullName?.trim()) {
        localStorage.setItem(GUEST_SUPPORT_NAME_KEY, data.fullName.trim());
      }
    }
    return response;
  },

  // GET /ticket-rooms/guest/{ticketRoomId} - Guest xem thông tin phòng & trạng thái Admin tiếp nhận
  async getGuestRoom(ticketRoomId: string): Promise<TicketRoom> {
    const response = (await apiClient.get<TicketRoom>(
      API_ENDPOINTS.TICKET_ROOMS.GUEST_BY_ID(ticketRoomId)
    )) as unknown as { ticketRoom?: TicketRoom; room?: TicketRoom; ticket?: TicketRoom };
    return (response?.ticketRoom || response?.room || response?.ticket || response) as TicketRoom;
  },

  // GET /ticket-rooms/guest/{ticketRoomId}/messages - Guest lấy lịch sử tin nhắn
  async getGuestMessages(
    ticketRoomId: string,
    params?: GetTicketMessagesQueryParams
  ): Promise<TicketMessage[]> {
    const response = (await apiClient.get(
      API_ENDPOINTS.TICKET_ROOMS.GUEST_MESSAGES(ticketRoomId),
      {
        params: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 50,
        },
      }
    )) as unknown as
      | TicketMessage[]
      | { messages?: TicketMessage[]; history_chat?: TicketMessage[]; data?: TicketMessage[] };
    if (Array.isArray(response)) {
      return response;
    }
    return response?.messages || response?.history_chat || response?.data || [];
  },

  // POST /ticket-rooms/guest/{ticketRoomId}/messages - Guest gửi tin nhắn chat với System Admin
  async sendGuestMessage(
    ticketRoomId: string,
    data: SendGuestTicketMessageDto
  ): Promise<TicketMessage> {
    const response = await apiClient.post<TicketMessage>(
      API_ENDPOINTS.TICKET_ROOMS.GUEST_MESSAGES(ticketRoomId),
      {
        content: data.content,
        guestName: data.guestName || undefined,
        messageType: data.messageType || "text",
        storageObjectId: data.storageObjectId || null,
      }
    );
    return response as unknown as TicketMessage;
  },

  // PATCH /ticket-rooms/guest/{ticketRoomId}/close - Guest chủ động đóng phòng hỗ trợ
  async closeGuestRoom(ticketRoomId: string): Promise<TicketRoom> {
    const response = (await apiClient.patch<TicketRoom>(
      API_ENDPOINTS.TICKET_ROOMS.GUEST_CLOSE(ticketRoomId)
    )) as unknown as { ticketRoom?: TicketRoom; room?: TicketRoom; ticket?: TicketRoom };
    return (response?.ticketRoom || response?.room || response?.ticket || response) as TicketRoom;
  },
};
