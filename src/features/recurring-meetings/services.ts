import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  RecurringMeeting,
  CreateRecurringMeetingDto,
  CreateRecurringMeetingResponse,
  UpdateRecurringMeetingDto,
} from "./types";

function unwrapListResponse(response: unknown): RecurringMeeting[] {
  if (Array.isArray(response)) {
    return response as RecurringMeeting[];
  }
  const wrapped = response as { data?: unknown } | undefined;
  return Array.isArray(wrapped?.data) ? (wrapped.data as RecurringMeeting[]) : [];
}

export const recurringMeetingService = {
  // GET /recurring-meetings - Lấy danh sách các lịch tạo meeting-information định kỳ
  async getAll(workspaceId?: string): Promise<RecurringMeeting[]> {
    const response = await apiClient.get<RecurringMeeting[]>(
      API_ENDPOINTS.RECURRING_MEETINGS.BASE,
      workspaceId ? { params: { workspaceId } } : undefined
    );
    return unwrapListResponse(response);
  },

  // GET /recurring-meetings/me - Lấy toàn bộ lịch cuộc họp định kỳ do người dùng hiện tại đã thiết lập
  async getMySchedules(workspaceId?: string): Promise<RecurringMeeting[]> {
    const response = await apiClient.get<RecurringMeeting[]>(
      API_ENDPOINTS.RECURRING_MEETINGS.ME,
      workspaceId ? { params: { workspaceId } } : undefined
    );
    return unwrapListResponse(response);
  },

  // GET /recurring-meetings/{id} - Lấy chi tiết một lịch cuộc họp định kỳ theo ID
  async getById(id: string): Promise<RecurringMeeting> {
    const response = await apiClient.get<RecurringMeeting>(
      API_ENDPOINTS.RECURRING_MEETINGS.BY_ID(id)
    );
    return response as unknown as RecurringMeeting;
  },

  // POST /recurring-meetings - Tạo lịch tự động tạo meeting-information định kỳ
  async create(data: CreateRecurringMeetingDto): Promise<CreateRecurringMeetingResponse> {
    const response = await apiClient.post<CreateRecurringMeetingResponse>(
      API_ENDPOINTS.RECURRING_MEETINGS.BASE,
      data
    );
    return response as unknown as CreateRecurringMeetingResponse;
  },

  // PATCH /recurring-meetings/{id} - Cập nhật / bật tắt lịch tạo meeting-information định kỳ
  async update(id: string, data: UpdateRecurringMeetingDto): Promise<RecurringMeeting> {
    const response = await apiClient.patch<RecurringMeeting>(
      API_ENDPOINTS.RECURRING_MEETINGS.BY_ID(id),
      data
    );
    const wrapped = response as unknown as { schedule?: RecurringMeeting } | RecurringMeeting;
    if (wrapped && "schedule" in wrapped && wrapped.schedule) {
      return wrapped.schedule;
    }
    return response as unknown as RecurringMeeting;
  },

  // DELETE /recurring-meetings/{id} - Xóa lịch tạo meeting-information định kỳ
  async remove(id: string): Promise<unknown> {
    const response = await apiClient.delete(
      API_ENDPOINTS.RECURRING_MEETINGS.BY_ID(id)
    );
    return response;
  },
};
