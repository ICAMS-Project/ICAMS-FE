import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { voiceSampleService } from "../services";
import type {
  UploadVoiceSampleDto,
  CreateProfileDto,
  UpdateProfileDto,
  VoiceSample,
} from "../types";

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

export function useCreateVoiceSample(options?: { onSuccess?: (data: VoiceSample) => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateProfileDto) => voiceSampleService.create(data),
    onSuccess: (data) => {
      toast.success("Tạo Profile giọng nói thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PROFILES });
      options?.onSuccess?.(data);
    },
    onError: () => {
      toast.error("Tạo Profile giọng nói thất bại, vui lòng thử lại.");
    },
  });
}

export function useUploadVoiceSample(options?: { onSuccess?: (data: VoiceSample) => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UploadVoiceSampleDto) => {
      // 1. Tải lên bản ghi âm mẫu giọng nói mới
      const newProfile = await voiceSampleService.upload(data);

      // 2. Chuyển trạng thái các profile cũ sang "deleted" bằng cách gọi API remove
      const idsToDelete = [
        ...(data.oldProfileIds || []),
        ...(data.oldProfileId ? [data.oldProfileId] : []),
      ];

      if (idsToDelete.length > 0) {
        const uniqueIds = Array.from(new Set(idsToDelete)).filter(
          (id) => String(id) !== String(newProfile.id)
        );

        if (uniqueIds.length > 0) {
          await Promise.allSettled(
            uniqueIds.map((id) => voiceSampleService.remove(id))
          );
        }
      }

      return {
        profile: newProfile,
        hasReplacedOld: idsToDelete.length > 0,
      };
    },
    onSuccess: ({ profile, hasReplacedOld }) => {
      if (hasReplacedOld) {
        toast.success(
          "Tạo hồ sơ giọng nói mới thành công! Hồ sơ cũ đã được chuyển sang trạng thái Deleted."
        );
      } else {
        toast.success("Tải lên bản ghi mẫu giọng nói thành công!");
      }
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PROFILES });
      options?.onSuccess?.(profile);
    },
    onError: () => {
      toast.error("Tải lên thất bại, vui lòng thử lại.");
    },
  });
}

export function useUpdateVoiceSample(options?: { onSuccess?: (data: VoiceSample) => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string | number;
      data: UpdateProfileDto;
    }) => voiceSampleService.update(id, data),
    onSuccess: (data, variables) => {
      toast.success("Cập nhật Profile giọng nói thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PROFILES });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.VOICE_SAMPLE_DETAIL(variables.id),
      });
      options?.onSuccess?.(data);
    },
    onError: () => {
      toast.error("Cập nhật Profile thất bại, vui lòng thử lại.");
    },
  });
}

export function useDeleteVoiceSample(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => voiceSampleService.remove(id),
    onSuccess: (_data, id) => {
      toast.success("Xóa bản ghi mẫu giọng nói thành công!");

      queryClient.setQueryData(
        QUERY_KEYS.VOICE_SAMPLES,
        (oldData: VoiceSample[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.filter((sample) => sample.id !== id);
        }
      );

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PROFILES });
      options?.onSuccess?.();
    },
    onError: () => {
      toast.error("Xóa bản ghi mẫu thất bại, vui lòng thử lại.");
    },
  });
}
