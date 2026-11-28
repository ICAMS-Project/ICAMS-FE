import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { useLanguageStore } from "@/shared/i18n";
import { systemSettingService } from "../services";
import type {
  ResetSystemSettingsDto,
  SystemSettingsResponse,
  UpdateSystemSettingsDto,
} from "../types";

const msg = (vi: string, en: string) =>
  useLanguageStore.getState().language === "en" ? en : vi;

export function useSystemSettings() {
  return useQuery({
    queryKey: QUERY_KEYS.SYSTEM_SETTINGS,
    queryFn: () => systemSettingService.getAll(),
  });
}

export function useUpdateSystemSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateSystemSettingsDto) =>
      systemSettingService.update(payload),
    onSuccess: (data) => {
      if (Array.isArray(data?.groups)) {
        queryClient.setQueryData<SystemSettingsResponse>(
          QUERY_KEYS.SYSTEM_SETTINGS,
          { groups: data.groups }
        );
      }
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.SYSTEM_SETTINGS,
      });
      toast.success(
        msg(
          "Cập nhật cấu hình hệ thống thành công!",
          "System settings updated successfully!"
        )
      );
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error?.response?.data?.message ||
          msg(
            "Không thể cập nhật cấu hình hệ thống. Vui lòng kiểm tra lại giá trị.",
            "Unable to update system settings. Please check your values."
          )
      );
    },
  });
}

export function useResetSystemSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload?: ResetSystemSettingsDto) =>
      systemSettingService.reset(payload),
    onSuccess: (data) => {
      if (Array.isArray(data?.groups)) {
        queryClient.setQueryData<SystemSettingsResponse>(
          QUERY_KEYS.SYSTEM_SETTINGS,
          { groups: data.groups }
        );
      }
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.SYSTEM_SETTINGS,
      });
      toast.success(
        msg(
          "Đã khôi phục cấu hình về giá trị mặc định!",
          "System settings reset to default!"
        )
      );
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error?.response?.data?.message ||
          msg(
            "Không thể khôi phục cấu hình mặc định.",
            "Unable to reset system settings to default."
          )
      );
    },
  });
}
