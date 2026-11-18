import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { voiceSampleService } from "../services";
import type {
  UploadVoiceSampleDto,
  CreateProfileDto,
  UpdateProfileDto,
  VoiceSample,
  GetVoiceSamplesParams,
} from "../types";

export function useVoiceSamples(params?: GetVoiceSamplesParams) {
  return useQuery({
    queryKey: params ? [...QUERY_KEYS.VOICE_SAMPLES, params] : QUERY_KEYS.VOICE_SAMPLES,
    queryFn: () => voiceSampleService.getAll(params),
  });
}

export function useMyVoiceProfiles() {
  return useQuery({
    queryKey: QUERY_KEYS.VOICE_SAMPLES_MY,
    queryFn: () => voiceSampleService.getMyProfiles(),
  });
}

export function useMyDefaultVoiceProfile() {
  return useQuery({
    queryKey: QUERY_KEYS.VOICE_SAMPLE_MY_DEFAULT,
    queryFn: () => voiceSampleService.getMyDefault(),
  });
}

export function useVoiceSamplesByUserIds(userIds: string[]) {
  const sortedIdsKey = [...new Set(userIds.map((id) => String(id).trim()).filter(Boolean))]
    .sort()
    .join(",");

  return useQuery({
    queryKey: [...QUERY_KEYS.VOICE_SAMPLES, "by-users", sortedIdsKey],
    queryFn: async () => {
      const ids = sortedIdsKey ? sortedIdsKey.split(",") : [];
      if (ids.length === 0) return [] as VoiceSample[];
      const lists = await Promise.all(ids.map((uid) => voiceSampleService.getByUserId(uid)));
      const map = new Map<string, VoiceSample>();
      for (const list of lists) {
        for (const item of list) {
          if (item && item.id !== undefined && item.id !== null) {
            map.set(String(item.id), {
              ...item,
              userId: item.userId ? String(item.userId) : undefined,
            });
          }
        }
      }
      return Array.from(map.values());
    },
    enabled: Boolean(sortedIdsKey),
  });
}

export function useSetDefaultVoiceSample(options?: { onSuccess?: (data: VoiceSample) => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => voiceSampleService.setDefault(id),
    onSuccess: (data) => {
      toast.success("Đã chọn hồ sơ giọng nói làm mặc định (Đang sử dụng)!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES_MY });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLE_MY_DEFAULT });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PROFILES });
      options?.onSuccess?.(data);
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Không thể đặt hồ sơ làm mặc định, vui lòng thử lại.");
    },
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

      // 2. Tự động đặt profile mới tạo làm profile mặc định (isDefault: true)
      if (newProfile?.id) {
        try {
          await voiceSampleService.setDefault(newProfile.id);
        } catch {
          // Bỏ qua lỗi phụ nếu backend tự động set
        }
      }

      return newProfile;
    },
    onSuccess: (profile) => {
      toast.success("Tải lên bản ghi mẫu giọng nói thành công và đã đặt làm mặc định!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES_MY });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLE_MY_DEFAULT });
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
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES_MY });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLE_MY_DEFAULT });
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
          return oldData.filter((sample) => String(sample.id) !== String(id));
        }
      );

      queryClient.setQueryData(
        QUERY_KEYS.VOICE_SAMPLES_MY,
        (oldData: VoiceSample[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.filter((sample) => String(sample.id) !== String(id));
        }
      );

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLES_MY });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.VOICE_SAMPLE_MY_DEFAULT });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PROFILES });
      options?.onSuccess?.();
    },
    onError: () => {
      toast.error("Xóa bản ghi mẫu thất bại, vui lòng thử lại.");
    },
  });
}
