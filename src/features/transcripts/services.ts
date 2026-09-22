import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type { Transcript, CreateTranscriptPayload, UpdateTranscriptPayload } from "./types";

export const transcriptsService = {
  getTranscripts: async (): Promise<Transcript[]> => {
    const response = await apiClient.get<Transcript[]>(API_ENDPOINTS.TRANSCRIPTS.BASE);
    return response as unknown as Transcript[];
  },

  getTranscriptDetail: async (id: string | number): Promise<Transcript> => {
    const response = await apiClient.get<Transcript>(API_ENDPOINTS.TRANSCRIPTS.BY_ID(id));
    return response as unknown as Transcript;
  },

  createTranscript: async (payload: CreateTranscriptPayload): Promise<Transcript> => {
    const response = await apiClient.post<Transcript>(API_ENDPOINTS.TRANSCRIPTS.BASE, payload);
    return response as unknown as Transcript;
  },

  updateTranscript: async (id: string | number, payload: UpdateTranscriptPayload): Promise<Transcript> => {
    const response = await apiClient.patch<Transcript>(API_ENDPOINTS.TRANSCRIPTS.UPDATE(id), payload);
    return response as unknown as Transcript;
  },

  deleteTranscript: async (id: string | number): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.TRANSCRIPTS.DELETE(id));
  },

  sendSttAll: async (audioUploadId: string | number): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.TRANSCRIPTS.SEND_STT_ALL(audioUploadId));
  }
};
