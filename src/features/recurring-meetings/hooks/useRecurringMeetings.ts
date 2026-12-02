import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { recurringMeetingService } from "../services";
import type {
  CreateRecurringMeetingDto,
  CreateRecurringMeetingResponse,
  RecurringMeeting,
  UpdateRecurringMeetingDto,
} from "../types";

function getErrorMessage(error: unknown, fallback: string): string {
  const err = error as { response?: { data?: { message?: string | string[] } } };
  const msg = err?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || fallback;
}

export function useRecurringMeetings(
  workspaceId?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: workspaceId
      ? [...QUERY_KEYS.RECURRING_MEETINGS, { workspaceId }]
      : QUERY_KEYS.RECURRING_MEETINGS,
    queryFn: () => recurringMeetingService.getAll(workspaceId),
    enabled: options?.enabled ?? true,
  });
}

export function useMyRecurringMeetings(
  workspaceId?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: QUERY_KEYS.RECURRING_MEETINGS_ME(workspaceId),
    queryFn: () => recurringMeetingService.getMySchedules(workspaceId),
    enabled: options?.enabled ?? true,
  });
}

export function useRecurringMeetingDetail(
  id?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: QUERY_KEYS.RECURRING_MEETING_DETAIL(id || ""),
    queryFn: () => recurringMeetingService.getById(id || ""),
    enabled: options?.enabled !== undefined ? Boolean(id) && options.enabled : Boolean(id),
  });
}

export function useCreateRecurringMeeting(options?: {
  onSuccess?: (res: CreateRecurringMeetingResponse) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateRecurringMeetingDto) => recurringMeetingService.create(data),
    onSuccess: (res) => {
      toast.success(res?.message || "Đã thiết lập lịch tạo cuộc họp định kỳ thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RECURRING_MEETINGS });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
      options?.onSuccess?.(res);
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Không thể tạo lịch họp định kỳ, vui lòng thử lại."));
    },
  });
}

export function useUpdateRecurringMeeting(options?: {
  onSuccess?: (data: RecurringMeeting) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRecurringMeetingDto }) =>
      recurringMeetingService.update(id, data),
    onSuccess: (data, variables) => {
      toast.success("Cập nhật lịch họp định kỳ thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RECURRING_MEETINGS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.RECURRING_MEETING_DETAIL(variables.id),
      });
      options?.onSuccess?.(data);
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Cập nhật lịch họp định kỳ thất bại, vui lòng thử lại."));
    },
  });
}

export function useDeleteRecurringMeeting(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => recurringMeetingService.remove(id),
    onSuccess: () => {
      toast.success("Đã xóa lịch họp định kỳ!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.RECURRING_MEETINGS });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Xóa lịch họp định kỳ thất bại, vui lòng thử lại."));
    },
  });
}
