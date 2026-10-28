import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  Workspace,
  WorkspaceListResponse,
  CreateWorkspaceDto,
  UpdateWorkspaceDto,
  AssignUserToWorkspaceDto,
} from "./types";

export const workspaceService = {
  // Lấy tất cả Workspace kèm danh sách người dùng (System Admin)
  async getAll(): Promise<WorkspaceListResponse> {
    const response = await apiClient.get<WorkspaceListResponse>(
      API_ENDPOINTS.WORKSPACES.BASE
    );
    return response as unknown as WorkspaceListResponse;
  },

  // Lấy danh sách Workspace của người dùng hiện tại (Chỉ System Admin) - GET /workspaces/my-workspaces
  async getMyWorkspaces(): Promise<WorkspaceListResponse> {
    const response = await apiClient.get<WorkspaceListResponse>(
      API_ENDPOINTS.WORKSPACES.MY_WORKSPACES
    );
    return response as unknown as WorkspaceListResponse;
  },

  // Tìm Workspace theo ID kèm danh sách người dùng (System Admin)
  async getById(id: string): Promise<Workspace> {
    const response = await apiClient.get<Workspace>(
      API_ENDPOINTS.WORKSPACES.BY_ID(id)
    );
    return response as unknown as Workspace;
  },

  // Tạo mới Workspace (System Admin)
  async create(data: CreateWorkspaceDto): Promise<Workspace> {
    const response = await apiClient.post<Workspace>(
      API_ENDPOINTS.WORKSPACES.BASE,
      data
    );
    return response as unknown as Workspace;
  },

  // Cập nhật Workspace theo ID (Chỉ System Admin) - PATCH /workspaces/{id}
  async update(id: string, data: UpdateWorkspaceDto): Promise<Workspace> {
    const response = await apiClient.patch<Workspace>(
      API_ENDPOINTS.WORKSPACES.BY_ID(id),
      data
    );
    return response as unknown as Workspace;
  },

  // Soft delete: chuyển trạng thái active / inactive Workspace (Chỉ System Admin) - DELETE /workspaces/{id}
  async softDelete(id: string): Promise<unknown> {
    const response = await apiClient.delete(
      API_ENDPOINTS.WORKSPACES.BY_ID(id)
    );
    return response;
  },

  // Gán người dùng vào Workspace (System Admin)
  async assignUser(
    workspaceId: string,
    data: AssignUserToWorkspaceDto
  ): Promise<unknown> {
    const response = await apiClient.post(
      API_ENDPOINTS.WORKSPACES.ASSIGN_USER(workspaceId),
      data
    );
    return response;
  },

  // Xóa người dùng khỏi Workspace qua URL (Chỉ System Admin) - DELETE /workspaces/{id}/users/{userId}
  async removeUser(workspaceId: string, userId: string): Promise<unknown> {
    const response = await apiClient.delete(
      API_ENDPOINTS.WORKSPACES.REMOVE_USER(workspaceId, userId)
    );
    return response;
  },
};
