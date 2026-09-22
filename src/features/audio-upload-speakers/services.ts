import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type { AudioUploadSpeaker, AssignSpeakerDto } from "./types";

export const audioUploadSpeakersService = {
  getByAudioUploadId: async (audioUploadId: string | number): Promise<AudioUploadSpeaker[]> => {
    const response = await apiClient.get<AudioUploadSpeaker[]>(
      API_ENDPOINTS.AUDIO_UPLOAD_SPEAKERS.BY_AUDIO_UPLOAD(audioUploadId)
    );
    return response as unknown as AudioUploadSpeaker[];
  },

  getBySpeakerId: async (speakerId: string | number): Promise<AudioUploadSpeaker[]> => {
    const response = await apiClient.get<AudioUploadSpeaker[]>(
      API_ENDPOINTS.AUDIO_UPLOAD_SPEAKERS.BY_SPEAKER(speakerId)
    );
    return response as unknown as AudioUploadSpeaker[];
  },

  assignSpeaker: async (payload: AssignSpeakerDto): Promise<void> => {
    const response = await apiClient.post(
      API_ENDPOINTS.AUDIO_UPLOAD_SPEAKERS.BASE,
      payload
    );
    return response as unknown as void;
  },

  removeSpeaker: async (audioUploadId: string | number, speakerId: string | number): Promise<void> => {
    await apiClient.delete(
      API_ENDPOINTS.AUDIO_UPLOAD_SPEAKERS.DELETE(audioUploadId, speakerId)
    );
  },
};
