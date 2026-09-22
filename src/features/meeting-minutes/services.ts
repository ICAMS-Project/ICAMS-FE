import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type { MeetingMinute, UpdateMeetingMinuteDto } from "./types";

export const meetingMinuteService = {
  async getAll(): Promise<MeetingMinute[]> {
    const response = await apiClient.get<MeetingMinute[]>(
      API_ENDPOINTS.MEETING_MINUTES.BASE
    );
    return response as unknown as MeetingMinute[];
  },

  async getById(id: string | number): Promise<MeetingMinute> {
    const response = await apiClient.get<MeetingMinute>(
      API_ENDPOINTS.MEETING_MINUTES.BY_ID(id)
    );
    return response as unknown as MeetingMinute;
  },

  async generate(audioUploadId: string | number): Promise<void> {
    await apiClient.post(API_ENDPOINTS.MEETING_MINUTES.GENERATE(audioUploadId));
  },

  async update(id: string | number, data: UpdateMeetingMinuteDto): Promise<MeetingMinute> {
    const response = await apiClient.patch<MeetingMinute>(
      API_ENDPOINTS.MEETING_MINUTES.UPDATE(id),
      data
    );
    return response as unknown as MeetingMinute;
  },

  async remove(id: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.MEETING_MINUTES.DELETE(id));
  },
};
