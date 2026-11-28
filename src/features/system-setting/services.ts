import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  ResetSystemSettingsDto,
  SystemSettingMutationResponse,
  SystemSettingsResponse,
  UpdateSystemSettingsDto,
} from "./types";

export const systemSettingService = {
  // Lấy toàn bộ cấu hình hệ thống theo nhóm - GET /system-settings
  async getAll(): Promise<SystemSettingsResponse> {
    const response = await apiClient.get<SystemSettingsResponse>(
      API_ENDPOINTS.SYSTEM_SETTINGS.LIST
    );
    return response as unknown as SystemSettingsResponse;
  },

  // Cập nhật một hoặc nhiều cấu hình - PATCH /system-settings
  async update(
    payload: UpdateSystemSettingsDto
  ): Promise<SystemSettingMutationResponse> {
    const response = await apiClient.patch<SystemSettingMutationResponse>(
      API_ENDPOINTS.SYSTEM_SETTINGS.UPDATE,
      payload
    );
    return response as unknown as SystemSettingMutationResponse;
  },

  // Đưa cấu hình về mặc định (bỏ trống keys = toàn bộ) - POST /system-settings/reset
  async reset(
    payload?: ResetSystemSettingsDto
  ): Promise<SystemSettingMutationResponse> {
    const response = await apiClient.post<SystemSettingMutationResponse>(
      API_ENDPOINTS.SYSTEM_SETTINGS.RESET,
      payload ?? {}
    );
    return response as unknown as SystemSettingMutationResponse;
  },
};
