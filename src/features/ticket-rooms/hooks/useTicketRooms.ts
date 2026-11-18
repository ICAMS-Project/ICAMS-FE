import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { ticketRoomService } from "../services";
import type {
  TicketRoom,
  TicketRoomStatus,
  CreateTicketRoomDto,
  AssignTicketRoomDto,
  UpdateTicketRoomStatusDto,
  SendTicketMessageDto,
} from "../types";

export function useTicketRooms(status?: TicketRoomStatus | string) {
  return useQuery({
    queryKey: status
      ? QUERY_KEYS.TICKET_ROOMS_BY_STATUS(status)
      : QUERY_KEYS.TICKET_ROOMS,
    queryFn: () => ticketRoomService.getAll(status),
  });
}

export function useTicketRoomDetail(id?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.TICKET_ROOM_DETAIL(id || ""),
    queryFn: () => ticketRoomService.getById(id || ""),
    enabled: !!id,
  });
}

export function useCreateTicketRoom(options?: {
  onSuccess?: (created: TicketRoom) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateTicketRoomDto) => ticketRoomService.create(data),
    onSuccess: (result) => {
      toast.success("Mở phòng yêu cầu hỗ trợ thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
      options?.onSuccess?.(result);
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Mở phòng hỗ trợ thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useAssignTicketRoom(options?: {
  onSuccess?: (updated: TicketRoom) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: AssignTicketRoomDto }) =>
      ticketRoomService.assignAdmin(id, data),
    onSuccess: (result, variables) => {
      toast.success("Đã phân công quản trị viên xử lý ticket thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.TICKET_ROOM_DETAIL(variables.id),
      });
      options?.onSuccess?.(result);
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Phân công hỗ trợ thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useUpdateTicketRoomStatus(options?: {
  onSuccess?: (updated: TicketRoom) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateTicketRoomStatusDto;
    }) => ticketRoomService.updateStatus(id, data),
    onSuccess: (result, variables) => {
      toast.success("Cập nhật trạng thái phòng hỗ trợ thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TICKET_ROOMS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.TICKET_ROOM_DETAIL(variables.id),
      });
      options?.onSuccess?.(result);
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Cập nhật trạng thái thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

// ─── Chat Messages REST API Hooks (Dự phòng cho WebSocket) ──────────

export function useTicketMessages(ticketRoomId?: string, page = 1) {
  return useQuery({
    queryKey: QUERY_KEYS.TICKET_ROOM_MESSAGES(ticketRoomId || "", page),
    queryFn: () =>
      ticketRoomService.getMessages(ticketRoomId || "", { page, limit: 50 }),
    enabled: !!ticketRoomId,
  });
}

export function useSendTicketMessageFallback(options?: {
  onSuccess?: () => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ticketRoomId,
      data,
    }: {
      ticketRoomId: string;
      data: SendTicketMessageDto;
    }) => ticketRoomService.sendMessage(ticketRoomId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.TICKET_ROOM_MESSAGES(variables.ticketRoomId),
      });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Gửi tin nhắn thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useMarkMessagesReadFallback() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ticketRoomId: string) =>
      ticketRoomService.markMessagesRead(ticketRoomId),
    onSuccess: (_, ticketRoomId) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.TICKET_ROOM_DETAIL(ticketRoomId),
      });
    },
  });
}
