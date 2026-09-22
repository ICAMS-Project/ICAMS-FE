import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  AudioUpload,
  AudioUploadListResponse,
  UploadAudioMeetingDto,
} from "./types";

export const audioUploadService = {
  async getAll(): Promise<AudioUploadListResponse> {
    const response = await apiClient.get<AudioUploadListResponse>(
      API_ENDPOINTS.AUDIO_UPLOADS.BASE
    );
    return response as unknown as AudioUploadListResponse;
  },

  async getById(id: string | number): Promise<AudioUpload> {
    const response = await apiClient.get<AudioUpload>(
      API_ENDPOINTS.AUDIO_UPLOADS.BY_ID(id)
    );
    return response as unknown as AudioUpload;
  },

  async upload({ file }: UploadAudioMeetingDto): Promise<AudioUpload> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await apiClient.post<AudioUpload>(
      API_ENDPOINTS.AUDIO_UPLOADS.UPLOAD,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response as unknown as AudioUpload;
  },

  async remove(id: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.AUDIO_UPLOADS.DELETE(id));
  },
};
