import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type { AudioSegment } from "./types";

export const audioSegmentsService = {
  getAudioSegments: async (): Promise<AudioSegment[]> => {
    const response = await apiClient.get<AudioSegment[]>(API_ENDPOINTS.AUDIO_SEGMENTS.BASE);
    return response as unknown as AudioSegment[];
  },

  getAudioSegmentDetail: async (id: string | number): Promise<AudioSegment> => {
    const response = await apiClient.get<AudioSegment>(API_ENDPOINTS.AUDIO_SEGMENTS.BY_ID(id));
    return response as unknown as AudioSegment;
  },

  updateAudioSegment: async (id: string | number, payload: Partial<AudioSegment>): Promise<AudioSegment> => {
    const response = await apiClient.patch<AudioSegment>(API_ENDPOINTS.AUDIO_SEGMENTS.UPDATE(id), payload);
    return response as unknown as AudioSegment;
  },

  deleteAudioSegment: async (id: string | number): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.AUDIO_SEGMENTS.DELETE(id));
  },

  dispatchQueue: async (audioUploadId: number): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUDIO_SEGMENTS.DISPATCH_QUEUE, { audioUploadId });
  },

  identifyAll: async (audioUploadId: string | number): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUDIO_SEGMENTS.IDENTIFY_ALL(audioUploadId));
  },

  getByAudioUploadId: async (audioUploadId: string | number): Promise<AudioSegment[]> => {
    const response = await apiClient.get<AudioSegment[]>(
      API_ENDPOINTS.AUDIO_SEGMENTS.BY_UPLOAD(audioUploadId)
    );
    return response as unknown as AudioSegment[];
  },
};
