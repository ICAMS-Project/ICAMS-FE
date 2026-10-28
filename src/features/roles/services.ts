import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  Role,
  RoleListResponse,
  CreateRoleDto,
  UpdateRoleDto,
} from "./types";

export const roleService = {
  // Lấy danh sách tất cả vai trò (Chỉ System Admin) - GET /roles
  async getAll(): Promise<RoleListResponse> {
    const response = await apiClient.get<RoleListResponse>(
      API_ENDPOINTS.ROLES.BASE
    );
    return response as unknown as RoleListResponse;
  },

  // Lấy thông tin chi tiết vai trò theo ID (Chỉ System Admin) - GET /roles/{id}
  async getById(id: string | number): Promise<Role> {
    const response = await apiClient.get<Role>(
      API_ENDPOINTS.ROLES.BY_ID(id)
    );
    return response as unknown as Role;
  },

  // Tạo vai trò mới (Chỉ System Admin) - POST /roles
  async create(data: CreateRoleDto): Promise<Role> {
    const response = await apiClient.post<Role>(
      API_ENDPOINTS.ROLES.CREATE,
      data
    );
    return response as unknown as Role;
  },

  // Cập nhật thông tin vai trò theo ID (Chỉ System Admin) - PATCH /roles/{id}
  async update(id: string | number, data: UpdateRoleDto): Promise<Role> {
    const response = await apiClient.patch<Role>(
      API_ENDPOINTS.ROLES.UPDATE(id),
      data
    );
    return response as unknown as Role;
  },

  // Soft delete: chuyển trạng thái active / inactive của vai trò (Chỉ System Admin) - DELETE /roles/{id}
  async toggleStatus(id: string | number): Promise<unknown> {
    const response = await apiClient.delete(
      API_ENDPOINTS.ROLES.DELETE(id)
    );
    return response;
  },
};
