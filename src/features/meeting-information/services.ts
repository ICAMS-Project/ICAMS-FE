import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  MeetingInformation,
  MeetingInformationWithUsers,
  MeetingInformationListResponse,
  GetMyMeetingsParams,
  MeetingInformationPaginationMeta,
  MyMeetingsResponse,
  CreateMeetingInformationDto,
  UpdateMeetingInformationDto,
  AddMeetingInformationUserDto,
} from "./types";

export const meetingInformationService = {
  // GET /meeting-information - Lấy danh sách tất cả biên bản cuộc họp (System Admin, Customer)
  async getAll(workspaceId?: string): Promise<MeetingInformationListResponse> {
    const response = await apiClient.get<MeetingInformationListResponse>(
      API_ENDPOINTS.MEETING_INFORMATION.BASE,
      { params: workspaceId ? { workspaceId } : undefined }
    );
    if (Array.isArray(response)) {
      return response;
    }
    const wrapped = response as unknown as { data?: MeetingInformationListResponse };
    return Array.isArray(wrapped?.data) ? wrapped.data : [];
  },

  // GET /meeting-information/my-meeting - Lấy toàn bộ cuộc họp mà người dùng hiện tại tham gia hoặc tạo (lọc theo workspaceId và phân trang)
  async getMyMeetings(params?: GetMyMeetingsParams): Promise<MyMeetingsResponse> {
    const cleanParams = params
      ? {
          ...(params.workspaceId ? { workspaceId: params.workspaceId } : {}),
          ...(params.page !== undefined ? { page: params.page } : {}),
          ...(params.limit !== undefined ? { limit: params.limit } : {}),
        }
      : undefined;

    const response = await apiClient.get<
      MeetingInformation[] | { data?: MeetingInformation[]; meta?: MeetingInformationPaginationMeta }
    >(
      API_ENDPOINTS.MEETING_INFORMATION.MY_MEETING,
      cleanParams && Object.keys(cleanParams).length > 0 ? { params: cleanParams } : undefined
    );

    if (Array.isArray(response)) {
      return Object.assign([...response], { data: response }) as MyMeetingsResponse;
    }

    const wrapped = response as unknown as {
      data?: MeetingInformation[];
      meta?: MeetingInformationPaginationMeta;
    };
    const list = Array.isArray(wrapped?.data) ? wrapped.data : [];
    return Object.assign([...list], {
      data: list,
      meta: wrapped?.meta,
    }) as MyMeetingsResponse;
  },

  // GET /meeting-information/{id} - Lấy chi tiết biên bản cuộc họp theo ID (System Admin, Mana, Manager, Participant, Secretary)
  async getById(id: string): Promise<MeetingInformation> {
    const response = await apiClient.get<MeetingInformation>(
      API_ENDPOINTS.MEETING_INFORMATION.BY_ID(id)
    );
    return response as unknown as MeetingInformation;
  },

  // GET /meeting-information/{id}/users - Lấy thông tin cuộc họp kèm toàn bộ thành viên (System Admin, Mana, Manager, Participant, Secretary)
  async getMeetingUsers(id: string): Promise<MeetingInformationWithUsers> {
    const response = await apiClient.get<MeetingInformationWithUsers>(
      API_ENDPOINTS.MEETING_INFORMATION.USERS(id)
    );
    return response as unknown as MeetingInformationWithUsers;
  },

  // GET /meeting-information/emails?meetingInformationId=... - Lấy toàn bộ danh sách email của những người có trong cuộc họp
  async getMeetingEmails(meetingInformationId: string): Promise<string[]> {
    const response = await apiClient.get<string[]>(
      API_ENDPOINTS.MEETING_INFORMATION.EMAILS,
      { params: { meetingInformationId } }
    );
    return Array.isArray(response) ? (response as string[]) : [];
  },

  // POST /meeting-information - Tạo mới một biên bản cuộc họp (Chỉ System Admin hoặc Mana của Workspace)
  async create(data: CreateMeetingInformationDto): Promise<MeetingInformation> {
    const response = await apiClient.post<MeetingInformation>(
      API_ENDPOINTS.MEETING_INFORMATION.BASE,
      data
    );
    const created = response as unknown as MeetingInformation;
    if (created?.id) {
      try {
        const withUsers = await this.getMeetingUsers(created.id);
        const autoAssignedUsers =
          withUsers?.meetingUsers ||
          created.meetingUsers ||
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
      users: [],
    };
  },

  // PATCH /meeting-information/{id} - Cập nhật biên bản cuộc họp theo ID (System Admin, Mana, Manager)
  async update(id: string, data: UpdateMeetingInformationDto): Promise<MeetingInformation> {
    const response = await apiClient.patch<MeetingInformation>(
      API_ENDPOINTS.MEETING_INFORMATION.UPDATE(id),
      data
    );
    return response as unknown as MeetingInformation;
  },

  // DELETE /meeting-information/{id} - Soft delete: active <-> inactive (System Admin, Mana, Manager)
  async softDelete(id: string): Promise<unknown> {
    const response = await apiClient.delete(
      API_ENDPOINTS.MEETING_INFORMATION.DELETE(id)
    );
    return response;
  },

  // POST /meeting-information/{id}/users - Thêm người dùng vào cuộc họp với role Manager, Participant hoặc Secretary
  async addUser(
    meetingInformationId: string,
    data: AddMeetingInformationUserDto
  ): Promise<unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.MEETING_INFORMATION.ASSIGN_USER(meetingInformationId),
      data
    );
    return response;
  },

  // DELETE /meeting-information/{id}/users/{userId} - Xóa người dùng khỏi cuộc họp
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
