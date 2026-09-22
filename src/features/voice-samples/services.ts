import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  VoiceSample,
  VoiceSampleListResponse,
  UploadVoiceSampleDto,
} from "./types";

export const voiceSampleService = {
  async getAll(): Promise<VoiceSampleListResponse> {
    const response = await apiClient.get<VoiceSampleListResponse>(
      API_ENDPOINTS.VOICE_SAMPLES.BASE
    );
    return response as unknown as VoiceSampleListResponse;
  },

  async getById(id: string | number): Promise<VoiceSample> {
    const response = await apiClient.get<VoiceSample>(
      API_ENDPOINTS.VOICE_SAMPLES.BY_ID(id)
    );
    return response as unknown as VoiceSample;
  },

  async upload({ speakerId, file }: UploadVoiceSampleDto): Promise<VoiceSample> {
    const formData = new FormData();
    formData.append("speakerId", speakerId.toString());
    formData.append("file", file);

    const response = await apiClient.post<VoiceSample>(
      API_ENDPOINTS.VOICE_SAMPLES.UPLOAD,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response as unknown as VoiceSample;
  },

  async remove(id: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.VOICE_SAMPLES.DELETE(id));
  },
};
