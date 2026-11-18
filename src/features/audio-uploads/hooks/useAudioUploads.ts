import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { audioUploadService } from "../services";
import type {
  UploadAudioMeetingDto,
  AudioUpload,
  GetAudioUploadsParams,
} from "../types";

export function useAudioUploads(params?: GetAudioUploadsParams) {
  return useQuery({
    queryKey: params ? [...QUERY_KEYS.AUDIO_UPLOADS, params] : QUERY_KEYS.AUDIO_UPLOADS,
    queryFn: () => audioUploadService.getAll(params),
  });
}

export function useAudioUploadsByMeeting(meetingId?: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.AUDIO_UPLOADS, "by-meeting", meetingId || ""],
    queryFn: () => audioUploadService.getAll({ meetingId }),
    enabled: Boolean(meetingId),
  });
}

export function useAudioUploadDetail(id: string | number) {
  return useQuery({
    queryKey: QUERY_KEYS.AUDIO_UPLOAD_DETAIL(id),
    queryFn: () => audioUploadService.getById(id),
    enabled: !!id,
  });
}

export function useUploadAudio() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UploadAudioMeetingDto) => audioUploadService.upload(data),
    onSuccess: () => {
      toast.success("Tải lên bản ghi thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_UPLOADS });
    },
    onError: () => {
      toast.error("Tải lên thất bại, vui lòng thử lại.");
    },
  });
}

export function useDeleteAudioUpload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => audioUploadService.remove(id),
    onSuccess: (_data, id) => {
      toast.success("Xóa bản ghi thành công!");
      
      queryClient.setQueryData(
        QUERY_KEYS.AUDIO_UPLOADS,
        (oldData: AudioUpload[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.filter((upload) => upload.id !== id);
        }
      );

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_UPLOADS });
    },
    onError: () => {
      toast.error("Xóa bản ghi thất bại, vui lòng thử lại.");
    },
  });
}
