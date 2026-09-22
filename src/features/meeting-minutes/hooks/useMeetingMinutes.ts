import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { meetingMinuteService } from "../services";
import type { UpdateMeetingMinuteDto } from "../types";

export const useMeetingMinutes = () => {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_MINUTES,
    queryFn: meetingMinuteService.getAll,
  });
};

export const useMeetingMinuteDetail = (id: string | number) => {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_MINUTE_DETAIL(id),
    queryFn: () => meetingMinuteService.getById(id),
    enabled: !!id,
  });
};

export const useGenerateMeetingMinute = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (audioUploadId: string | number) => meetingMinuteService.generate(audioUploadId),
    onSuccess: () => {
      toast.success("Đã gửi yêu cầu tạo biên bản họp", {
        description: "Vui lòng chờ trong giây lát...",
      });
      // Invalidate to fetch new minutes when generated (might need polling or socket in real life)
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES });
    },
    onError: () => {
      toast.error("Lỗi khi tạo biên bản họp", {
        description: "Vui lòng thử lại sau.",
      });
    },
  });
};

export const useUpdateMeetingMinute = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: UpdateMeetingMinuteDto }) =>
      meetingMinuteService.update(id, data),
    onSuccess: (_, variables) => {
      toast.success("Cập nhật biên bản họp thành công");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTE_DETAIL(variables.id) });
    },
    onError: () => {
      toast.error("Lỗi cập nhật biên bản họp");
    },
  });
};

export const useDeleteMeetingMinute = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => meetingMinuteService.remove(id),
    onSuccess: () => {
      toast.success("Xóa biên bản họp thành công");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES });
    },
    onError: () => {
      toast.error("Lỗi khi xóa biên bản họp");
    },
  });
};
