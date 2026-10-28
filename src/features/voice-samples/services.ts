import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  VoiceSample,
  VoiceSampleListResponse,
  UploadVoiceSampleDto,
  CreateProfileDto,
  UpdateProfileDto,
} from "./types";

export const voiceSampleService = {
  // Lấy danh sách Profile / Voice Sample - GET /profiles
  async getAll(): Promise<VoiceSampleListResponse> {
    const response = await apiClient.get<VoiceSampleListResponse>(
      API_ENDPOINTS.VOICE_SAMPLES.BASE
    );
    return response as unknown as VoiceSampleListResponse;
  },

  // Tìm Profile theo ID - GET /profiles/{id}
  async getById(id: string | number): Promise<VoiceSample> {
    const response = await apiClient.get<VoiceSample>(
      API_ENDPOINTS.VOICE_SAMPLES.BY_ID(id)
    );
    return response as unknown as VoiceSample;
  },

  // Tạo Profile mới - POST /profiles (System Admin & Customer)
  async create(data: CreateProfileDto): Promise<VoiceSample> {
    const response = await apiClient.post<VoiceSample>(
      API_ENDPOINTS.VOICE_SAMPLES.BASE,
      data
    );
    return response as unknown as VoiceSample;
  },

  // Upload voice sample mẫu âm thanh giọng nói - POST /profiles/upload-voice-sample
  async upload({
    file,
    userId,
    speakerId,
    sse = false,
  }: UploadVoiceSampleDto): Promise<VoiceSample> {
    const formData = new FormData();
    formData.append("file", file);

    const targetUserId = userId || (speakerId ? String(speakerId) : undefined);
    if (targetUserId) {
      formData.append("userId", targetUserId);
    }

    const url = `${API_ENDPOINTS.VOICE_SAMPLES.UPLOAD}?sse=${sse}`;
    const response = await apiClient.post<VoiceSample>(url, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response as unknown as VoiceSample;
  },

  // Cập nhật Profile theo ID - PATCH /profiles/{id} (System Admin & Customer)
  async update(
    id: string | number,
    data: UpdateProfileDto
  ): Promise<VoiceSample> {
    const response = await apiClient.patch<VoiceSample>(
      API_ENDPOINTS.VOICE_SAMPLES.UPDATE(id),
      data
    );
    return response as unknown as VoiceSample;
  },

  // Xóa Profile theo ID - DELETE /profiles/{id}
  async remove(id: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.VOICE_SAMPLES.DELETE(id));
  },
};
