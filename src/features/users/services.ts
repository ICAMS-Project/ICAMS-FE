import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type { User, UserListResponse, UpdateUserDto, GetUsersParams, UserPaginationMeta } from "./types";

export const userService = {
  // Lấy danh sách người dùng (Chỉ System Admin) - GET /users (hỗ trợ phân trang page, limit)
  async getAll(params?: GetUsersParams): Promise<UserListResponse> {
    // Nếu không truyền params (các modal gán user, chọn user cần toàn bộ danh sách), gửi limit lớn (100) để lấy trọn vẹn
    const requestParams = params ?? { page: 1, limit: 100 };

    const response = await apiClient.get<unknown>(
      API_ENDPOINTS.USERS.BASE,
      { params: requestParams }
    );

    let userList: User[] = [];
    let meta: UserPaginationMeta = {
      total: 0,
      page: requestParams.page || 1,
      limit: requestParams.limit || 20,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    };

    const rawData = response as unknown;

    if (rawData && typeof rawData === "object") {
      const res = rawData as Record<string, unknown>;
      // Định dạng mới từ backend: { data: [...], meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage } }
      if (Array.isArray(res.data)) {
        userList = [...(res.data as User[])];
        const rawMeta = (res.meta || {}) as Record<string, unknown>;
        const total = (rawMeta.total as number) ?? userList.length;
        const page = (rawMeta.page as number) ?? (requestParams.page || 1);
        const limit = (rawMeta.limit as number) ?? (requestParams.limit || 20);
        const totalPages = (rawMeta.totalPages as number) ?? Math.max(1, Math.ceil(total / limit));
        meta = {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: Boolean(rawMeta.hasNextPage ?? page < totalPages),
          hasPrevPage: Boolean(rawMeta.hasPrevPage ?? page > 1),
        };
      } else if (Array.isArray(rawData)) {
        userList = [...(rawData as User[])];
        const rawMeta = ((rawData as unknown as Record<string, unknown>).meta || {}) as Record<string, unknown>;
        const total = (rawMeta.total as number) ?? userList.length;
        const page = (rawMeta.page as number) ?? (requestParams.page || 1);
        const limit = (rawMeta.limit as number) ?? (requestParams.limit || userList.length || 20);
        const totalPages = (rawMeta.totalPages as number) ?? Math.max(1, Math.ceil(total / limit));
        meta = {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: Boolean(rawMeta.hasNextPage ?? page < totalPages),
          hasPrevPage: Boolean(rawMeta.hasPrevPage ?? page > 1),
        };
      } else if (Array.isArray(res.items)) {
        userList = [...(res.items as User[])];
        const total = (res.total as number) ?? userList.length;
        const page = requestParams.page || 1;
        const limit = requestParams.limit || 20;
        meta = {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
          hasNextPage: page < Math.ceil(total / limit),
          hasPrevPage: page > 1,
        };
      }
    }

    // Nếu caller không truyền params (nghĩa là muốn lấy toàn bộ người dùng) và server vẫn còn trang kế tiếp:
    if (!params && meta.totalPages > 1) {
      try {
        const remainingPagePromises = [];
        for (let p = 2; p <= meta.totalPages; p++) {
          remainingPagePromises.push(
            apiClient.get<unknown>(API_ENDPOINTS.USERS.BASE, {
              params: { page: p, limit: meta.limit },
            })
          );
        }
        const remainingResponses = await Promise.all(remainingPagePromises);
        for (const resItem of remainingResponses) {
          const raw = resItem as unknown;
          if (Array.isArray(raw)) {
            userList.push(...(raw as User[]));
          } else if (raw && typeof raw === "object") {
            const rawObj = raw as Record<string, unknown>;
            if (Array.isArray(rawObj.data)) {
              userList.push(...(rawObj.data as User[]));
            } else if (Array.isArray(rawObj.items)) {
              userList.push(...(rawObj.items as User[]));
            }
          }
        }

        // Loại bỏ trùng lặp nếu có
        const seenIds = new Set<string | number>();
        userList = userList.filter((u) => {
          if (!u.id) return true;
          if (seenIds.has(u.id)) return false;
          seenIds.add(u.id);
          return true;
        });

        meta = {
          total: userList.length,
          page: 1,
          limit: userList.length,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        };
      } catch (err) {
        console.warn("Could not fetch remaining user pages, returning page 1", err);
      }
    }

    return Object.assign([...userList], {
      data: userList,
      meta,
    }) as UserListResponse;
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
  ): Promise<{ message?: string; isActive?: string } | unknown> {
    const response = await apiClient.delete(
      API_ENDPOINTS.USERS.DELETE(id)
    );
    return response;
  },
};
