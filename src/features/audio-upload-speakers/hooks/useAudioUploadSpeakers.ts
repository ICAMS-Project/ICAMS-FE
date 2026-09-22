import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { audioUploadSpeakersService } from "../services";
import type { AssignSpeakerDto } from "../types";

export function useSpeakersByAudioUploadId(audioUploadId: string | number) {
  return useQuery({
    queryKey: QUERY_KEYS.AUDIO_UPLOAD_SPEAKERS(audioUploadId),
    queryFn: () => audioUploadSpeakersService.getByAudioUploadId(audioUploadId),
    enabled: !!audioUploadId,
  });
}

export function useAudioUploadsBySpeakerId(speakerId: string | number) {
  return useQuery({
    queryKey: QUERY_KEYS.SPEAKER_AUDIO_UPLOADS(speakerId),
    queryFn: () => audioUploadSpeakersService.getBySpeakerId(speakerId),
    enabled: !!speakerId,
  });
}

export function useAssignSpeaker() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AssignSpeakerDto) => audioUploadSpeakersService.assignSpeaker(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.AUDIO_UPLOAD_SPEAKERS(variables.audioUploadId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.SPEAKER_AUDIO_UPLOADS(variables.speakerId),
      });
      toast.success("Đã gán diễn giả thành công!");
    },
    onError: () => {
      toast.error("Không thể gán diễn giả. Vui lòng thử lại.");
    },
  });
}

export function useRemoveSpeaker() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ audioUploadId, speakerId }: { audioUploadId: string | number; speakerId: string | number }) =>
      audioUploadSpeakersService.removeSpeaker(audioUploadId, speakerId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.AUDIO_UPLOAD_SPEAKERS(variables.audioUploadId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.SPEAKER_AUDIO_UPLOADS(variables.speakerId),
      });
      toast.success("Đã xóa diễn giả khỏi bản ghi!");
    },
    onError: () => {
      toast.error("Không thể xóa diễn giả. Vui lòng thử lại.");
    },
  });
}
