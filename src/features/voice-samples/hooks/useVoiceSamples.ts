import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { voiceSampleService } from "../services";
import type { UploadVoiceSampleDto, VoiceSample } from "../types";

export function useVoiceSamples() {
  return useQuery({
    queryKey: QUERY_KEYS.VOICE_SAMPLES,
    queryFn: () => voiceSampleService.getAll(),
  });
}

export function useVoiceSampleDetail(id: string | number) {
  return useQuery({
    queryKey: QUERY_KEYS.VOICE_SAMPLE_DETAIL(id),
    queryFn: () => voiceSampleService.getById(id),
    enabled: !!id,
  });
}

export function useUploadVoiceSample() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UploadVoiceSampleDto) => voiceSampleService.upload(data),
    onSuccess: () => {
      toast.success("Tải lên bản ghi mẫu thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES });
    },
    onError: () => {
      toast.error("Tải lên thất bại, vui lòng thử lại.");
    },
  });
}

export function useDeleteVoiceSample() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => voiceSampleService.remove(id),
    onSuccess: (_data, id) => {
      toast.success("Xóa bản ghi mẫu thành công!");
      
      queryClient.setQueryData(
        QUERY_KEYS.VOICE_SAMPLES,
        (oldData: VoiceSample[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.filter((sample) => sample.id !== id);
        }
      );

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES });
    },
    onError: () => {
      toast.error("Xóa bản ghi mẫu thất bại, vui lòng thử lại.");
    },
  });
}
