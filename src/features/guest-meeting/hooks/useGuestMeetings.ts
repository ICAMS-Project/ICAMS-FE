import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { guestMeetingService } from "../services";
import { useGuestMeetingStore } from "../store";
import type {
  CreateGuestMeetingDto,
  GetGuestMeetingsParams,
  GuestMeeting,
  GuestMeetingSseCallbacks,
  UpdateGuestMeetingDto,
} from "../types";

export const GUEST_MEETING_QUERY_KEYS = {
  ALL: ["guest-meetings"] as const,
  LIST: (params?: GetGuestMeetingsParams) =>
    ["guest-meetings", "list", params || {}] as const,
  BY_MEETING: (meetingInformationId: string) =>
    ["guest-meetings", "meeting", meetingInformationId] as const,
  DETAIL: (id: string) => ["guest-meetings", "detail", id] as const,
};

export function useGuestMeetings(params?: GetGuestMeetingsParams) {
  return useQuery({
    queryKey: GUEST_MEETING_QUERY_KEYS.LIST(params),
    queryFn: () => guestMeetingService.getAll(params),
  });
}

export function useGuestMeetingDetail(id?: string) {
  return useQuery({
    queryKey: GUEST_MEETING_QUERY_KEYS.DETAIL(id || ""),
    queryFn: () => guestMeetingService.getById(id || ""),
    enabled: Boolean(id),
  });
}

export function useMeetingGuests(meetingInformationId?: string) {
  return useQuery({
    queryKey: GUEST_MEETING_QUERY_KEYS.BY_MEETING(meetingInformationId || ""),
    queryFn: () =>
      guestMeetingService.getByMeetingInformationId(meetingInformationId || ""),
    enabled: Boolean(meetingInformationId),
  });
}

const extractErrorMessage = (error: unknown, fallback: string): string => {
  const err = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = err?.response?.data?.message || err?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || fallback;
};

export function useCreateGuestMeeting(options?: {
  onSuccess?: (guest: GuestMeeting) => void;
  sseCallbacks?: GuestMeetingSseCallbacks;
}) {
  const queryClient = useQueryClient();
  const { startProcessing, updateProgress, completeProcessing, failProcessing } =
    useGuestMeetingStore.getState();

  return useMutation({
    mutationFn: (data: CreateGuestMeetingDto) => {
      const shouldUseSse = data.sse ?? Boolean(data.file);
      if (!shouldUseSse) {
        return guestMeetingService.create(data);
      }

      startProcessing("Đang tiếp nhận thông tin khách mời...");
      return guestMeetingService.createWithSSE(data, {
        signal: options?.sseCallbacks?.signal,
        onMessage: options?.sseCallbacks?.onMessage,
        onProgress: (percent, message, stage, raw) => {
          updateProgress(percent, message, stage);
          options?.sseCallbacks?.onProgress?.(percent, message, stage, raw);
        },
        onComplete: (guest, raw) => {
          completeProcessing(guest, raw?.message);
          options?.sseCallbacks?.onComplete?.(guest, raw);
        },
        onError: (err) => {
          failProcessing(err.message);
          options?.sseCallbacks?.onError?.(err);
        },
      });
    },
    onSuccess: (created, variables) => {
      toast.success("Thêm khách mời vào cuộc họp thành công!");
      queryClient.invalidateQueries({ queryKey: GUEST_MEETING_QUERY_KEYS.ALL });
      if (variables.meetingInformationId) {
        queryClient.invalidateQueries({
          queryKey: GUEST_MEETING_QUERY_KEYS.BY_MEETING(
            variables.meetingInformationId
          ),
        });
      }
      options?.onSuccess?.(created);
    },
    onError: (error) => {
      const message = extractErrorMessage(
        error,
        "Không thể thêm khách mời, vui lòng thử lại."
      );
      failProcessing(message);
      toast.error(message);
    },
  });
}

export function useUpdateGuestMeeting(options?: {
  onSuccess?: (guest: GuestMeeting) => void;
  sseCallbacks?: GuestMeetingSseCallbacks;
}) {
  const queryClient = useQueryClient();
  const { startProcessing, updateProgress, completeProcessing, failProcessing } =
    useGuestMeetingStore.getState();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateGuestMeetingDto }) => {
      const shouldUseSse = data.sse ?? Boolean(data.file);
      if (!shouldUseSse) {
        return guestMeetingService.update(id, data);
      }

      startProcessing("Đang cập nhật thông tin khách mời...");
      return guestMeetingService.updateWithSSE(id, data, {
        signal: options?.sseCallbacks?.signal,
        onMessage: options?.sseCallbacks?.onMessage,
        onProgress: (percent, message, stage, raw) => {
          updateProgress(percent, message, stage);
          options?.sseCallbacks?.onProgress?.(percent, message, stage, raw);
        },
        onComplete: (guest, raw) => {
          completeProcessing(guest, raw?.message);
          options?.sseCallbacks?.onComplete?.(guest, raw);
        },
        onError: (err) => {
          failProcessing(err.message);
          options?.sseCallbacks?.onError?.(err);
        },
      });
    },
    onSuccess: (updated, variables) => {
      toast.success("Cập nhật thông tin khách mời thành công!");
      queryClient.invalidateQueries({ queryKey: GUEST_MEETING_QUERY_KEYS.ALL });
      queryClient.invalidateQueries({
        queryKey: GUEST_MEETING_QUERY_KEYS.DETAIL(variables.id),
      });
      const targetMeetingId =
        updated?.meetingInformationId || variables.data.meetingInformationId;
      if (targetMeetingId) {
        queryClient.invalidateQueries({
          queryKey: GUEST_MEETING_QUERY_KEYS.BY_MEETING(targetMeetingId),
        });
      }
      options?.onSuccess?.(updated);
    },
    onError: (error) => {
      const message = extractErrorMessage(
        error,
        "Cập nhật khách mời thất bại, vui lòng thử lại."
      );
      failProcessing(message);
      toast.error(message);
    },
  });
}

export function useDeleteGuestMeeting(options?: {
  onSuccess?: () => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => guestMeetingService.remove(id),
    onSuccess: () => {
      toast.success("Đã xóa khách mời khỏi cuộc họp!");
      queryClient.invalidateQueries({ queryKey: GUEST_MEETING_QUERY_KEYS.ALL });
      options?.onSuccess?.();
    },
    onError: (error) => {
      toast.error(
        extractErrorMessage(error, "Xóa khách mời thất bại, vui lòng thử lại.")
      );
    },
  });
}
