import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/shared/constants";
import { audioSegmentsService } from "../services";
import type { AudioSegment } from "../types";

export const useAudioSegments = () => {
  return useQuery({
    queryKey: QUERY_KEYS.AUDIO_SEGMENTS,
    queryFn: audioSegmentsService.getAudioSegments,
  });
};

export const useAudioSegmentDetail = (id: string | number) => {
  return useQuery({
    queryKey: QUERY_KEYS.AUDIO_SEGMENT_DETAIL(id),
    queryFn: () => audioSegmentsService.getAudioSegmentDetail(id),
    enabled: !!id,
  });
};

export const useUpdateAudioSegment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string | number; payload: Partial<AudioSegment> }) =>
      audioSegmentsService.updateAudioSegment(id, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_SEGMENTS });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_SEGMENT_DETAIL(data.id) });
    },
  });
};

export const useDeleteAudioSegment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => audioSegmentsService.deleteAudioSegment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIO_SEGMENTS });
    },
  });
};

export const useDispatchQueue = () => {
  return useMutation({
    mutationFn: (audioUploadId: number) => audioSegmentsService.dispatchQueue(audioUploadId),
  });
};

export const useIdentifyAll = () => {
  return useMutation({
    mutationFn: (audioUploadId: string | number) => audioSegmentsService.identifyAll(audioUploadId),
  });
};

export const useAudioSegmentsByUpload = (audioUploadId?: string | number) => {
  return useQuery({
    queryKey: ["audio-segments", "by-upload", audioUploadId],
    queryFn: () => audioSegmentsService.getByAudioUploadId(audioUploadId!),
    enabled: !!audioUploadId,
  });
};
