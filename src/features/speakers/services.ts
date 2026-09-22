import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  Speaker,
  SpeakerListResponse,
  CreateSpeakerDto,
  UpdateSpeakerDto,
} from "./types";

export const speakerService = {
  async getAll(): Promise<SpeakerListResponse> {
    const response = await apiClient.get<SpeakerListResponse>(
      API_ENDPOINTS.SPEAKERS.BASE
    );
    return response as unknown as SpeakerListResponse;
  },

  async getById(id: string | number): Promise<Speaker> {
    const response = await apiClient.get<Speaker>(
      API_ENDPOINTS.SPEAKERS.BY_ID(id)
    );
    return response as unknown as Speaker;
  },

  async create(data: CreateSpeakerDto): Promise<Speaker> {
    const response = await apiClient.post<Speaker>(
      API_ENDPOINTS.SPEAKERS.BASE,
      data
    );
    return response as unknown as Speaker;
  },

  async update(id: string | number, data: UpdateSpeakerDto): Promise<Speaker> {
    const response = await apiClient.patch<Speaker>(
      API_ENDPOINTS.SPEAKERS.UPDATE(id),
      data
    );
    return response as unknown as Speaker;
  },

  async remove(id: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.SPEAKERS.DELETE(id));
  },
};
