import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  MeetingRecord,
  MeetingRecordWithUsers,
  MeetingRecordListResponse,
  CreateMeetingRecordDto,
  UpdateMeetingRecordDto,
  AddMeetingRecordUserDto,
} from "./types";

export const meetingRecordService = {
  // GET /meeting-records - Lấy danh sách tất cả biên bản cuộc họp (System Admin, Customer)
  async getAll(workspaceId?: string): Promise<MeetingRecordListResponse> {
    const response = await apiClient.get<MeetingRecordListResponse>(
      API_ENDPOINTS.MEETING_INFORMATION.BASE,
      { params: workspaceId ? { workspaceId } : undefined }
    );
    return response as unknown as MeetingRecordListResponse;
  },

  // GET /meeting-records/{id} - Lấy chi tiết biên bản cuộc họp theo ID (System Admin, Mana, Manager, Participant, Secretary)
  async getById(id: string): Promise<MeetingRecord> {
    const response = await apiClient.get<MeetingRecord>(
      API_ENDPOINTS.MEETING_INFORMATION.BY_ID(id)
    );
    return response as unknown as MeetingRecord;
  },

  // GET /meeting-records/{id}/users - Lấy thông tin cuộc họp kèm toàn bộ thành viên (System Admin, Mana, Manager, Participant, Secretary)
  async getMeetingUsers(id: string): Promise<MeetingRecordWithUsers> {
    const response = await apiClient.get<MeetingRecordWithUsers>(
      API_ENDPOINTS.MEETING_INFORMATION.USERS(id)
    );
    return response as unknown as MeetingRecordWithUsers;
  },

  // GET /meeting-information/emails?meetingInformationId=... - Lấy toàn bộ danh sách email của những người có trong cuộc họp
  async getMeetingEmails(meetingInformationId: string): Promise<string[]> {
    const response = await apiClient.get<string[]>(
      API_ENDPOINTS.MEETING_INFORMATION.EMAILS,
      { params: { meetingInformationId } }
    );
    return Array.isArray(response) ? (response as string[]) : [];
  },

  // POST /meeting-records - Tạo mới một biên bản cuộc họp (Chỉ System Admin hoặc Mana của Workspace)
  async create(data: CreateMeetingRecordDto): Promise<MeetingRecord> {
    const response = await apiClient.post<MeetingRecord>(
      API_ENDPOINTS.MEETING_INFORMATION.BASE,
      data
    );
    const created = response as unknown as MeetingRecord;
    if (created?.id) {
      try {
        const withUsers = await this.getMeetingUsers(created.id);
        const autoAssignedUsers =
          withUsers?.meetingUsers ||
          created.meetingUsers ||
          created.meetingRecordUsers ||
          created.users ||
          [];
        if (autoAssignedUsers.length > 0) {
          await Promise.allSettled(
            autoAssignedUsers.map((u) =>
              this.removeUser(created.id, String(u.userId))
            )
          );
        }
      } catch {
        // Ignore if no auto-assigned users need removal
      }
    }
    return {
      ...created,
      meetingUsers: [],
      meetingRecordUsers: [],
      users: [],
    };
  },

  // PATCH /meeting-records/{id} - Cập nhật biên bản cuộc họp theo ID (System Admin, Mana, Manager)
  async update(id: string, data: UpdateMeetingRecordDto): Promise<MeetingRecord> {
    const response = await apiClient.patch<MeetingRecord>(
      API_ENDPOINTS.MEETING_INFORMATION.UPDATE(id),
      data
    );
    return response as unknown as MeetingRecord;
  },

  // DELETE /meeting-records/{id} - Soft delete: active <-> inactive (System Admin, Mana, Manager)
  async softDelete(id: string): Promise<unknown> {
    const response = await apiClient.delete(
      API_ENDPOINTS.MEETING_INFORMATION.DELETE(id)
    );
    return response;
  },

  // POST /meeting-records/{id}/users - Thêm người dùng vào cuộc họp với role Manager, Participant hoặc Secretary
  async addUser(
    meetingInformationId: string,
    data: AddMeetingRecordUserDto
  ): Promise<unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.MEETING_INFORMATION.ASSIGN_USER(meetingInformationId),
      data
    );
    return response;
  },

  // DELETE /meeting-records/{id}/users/{userId} - Xóa người dùng khỏi cuộc họp
  async removeUser(
    meetingInformationId: string,
    userId: string
  ): Promise<unknown> {
    const response = await apiClient.delete(
      API_ENDPOINTS.MEETING_INFORMATION.REMOVE_USER(meetingInformationId, userId)
    );
    return response;
  },
};
