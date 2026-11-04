import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type { User, UserListResponse, UpdateUserDto } from "./types";

export const userService = {
  // Lấy danh sách tất cả người dùng (Chỉ System Admin) - GET /users
  async getAll(): Promise<UserListResponse> {
    const response = await apiClient.get<UserListResponse>(
      API_ENDPOINTS.USERS.BASE
    );
    return response as unknown as UserListResponse;
  },

  // Tìm người dùng theo ID - GET /users/{id}
  async getById(id: string | number): Promise<User> {
    const response = await apiClient.get<User>(
      API_ENDPOINTS.USERS.BY_ID(id)
    );
    return response as unknown as User;
  },

  // Cập nhật thông tin người dùng (Chỉ System Admin) - PATCH /users/{id}
  async update(id: string | number, data: UpdateUserDto): Promise<User> {
    const response = await apiClient.patch<User>(
      API_ENDPOINTS.USERS.UPDATE(id),
      data
    );
    return response as unknown as User;
  },

  // Khóa / Mở khóa tài khoản người dùng (Chỉ System Admin) - DELETE /users/{id}
  async toggleStatus(
    id: string | number
  ): Promise<{ message?: string; isActive?: string } | any> {
    const response = await apiClient.delete(
      API_ENDPOINTS.USERS.DELETE(id)
    );
    return response;
  },
};
