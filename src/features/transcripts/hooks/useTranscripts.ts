import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/shared/constants";
import { transcriptsService } from "../services";
import type { CreateTranscriptPayload, UpdateTranscriptPayload } from "../types";

export const useTranscripts = () => {
  return useQuery({
    queryKey: QUERY_KEYS.TRANSCRIPTS,
    queryFn: transcriptsService.getTranscripts,
  });
};

export const useTranscriptDetail = (id: string | number) => {
  return useQuery({
    queryKey: QUERY_KEYS.TRANSCRIPT_DETAIL(id),
    queryFn: () => transcriptsService.getTranscriptDetail(id),
    enabled: !!id,
  });
};

export const useCreateTranscript = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTranscriptPayload) => transcriptsService.createTranscript(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TRANSCRIPTS });
    },
  });
};

export const useUpdateTranscript = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string | number; payload: UpdateTranscriptPayload }) =>
      transcriptsService.updateTranscript(id, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TRANSCRIPTS });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TRANSCRIPT_DETAIL(data.id) });
    },
  });
};

export const useDeleteTranscript = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => transcriptsService.deleteTranscript(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TRANSCRIPTS });
    },
  });
};

export const useSendSttAll = () => {
  return useMutation({
    mutationFn: (audioUploadId: string | number) => transcriptsService.sendSttAll(audioUploadId),
  });
};
