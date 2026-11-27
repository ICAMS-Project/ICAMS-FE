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

export const useMyMeetingMinutes = () => {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_MINUTES_MY,
    queryFn: meetingMinuteService.getMyMinutes,
  });
};

export const useMeetingMinuteDetail = (id: string | number) => {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_MINUTE_DETAIL(id),
    queryFn: () => meetingMinuteService.getById(id),
    enabled: !!id,
  });
};

export const useMeetingMinuteByUpload = (audioUploadId?: string | number) => {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_MINUTES_BY_UPLOAD(audioUploadId || ""),
    queryFn: () => meetingMinuteService.getByAudioUploadId(audioUploadId!),
    enabled: !!audioUploadId,
  });
};

export const useSummaryMeetingMinute = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      meetingInformationId,
      audioUploadId,
      sse = false,
    }: {
      meetingInformationId?: string | number;
      audioUploadId?: string | number;
      sse?: boolean;
    }) => meetingMinuteService.summary({ meetingInformationId, audioUploadId, sse }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES_MY });
    },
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
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES_MY });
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
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES_MY });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTE_DETAIL(variables.id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PDF });
      if (variables.data.meetingId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.MEETING_INFORMATION_DETAIL(variables.data.meetingId),
        });
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.PDF_MEETING_MINUTES({
            meetingInformationId: variables.data.meetingId,
          }),
        });
      }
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
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_MINUTES_MY });
    },
    onError: () => {
      toast.error("Lỗi khi xóa biên bản họp");
    },
  });
};
