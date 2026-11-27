import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import { searchWorkspaceTranscriptsSchema } from "./schema";
import type {
  Workspace,
  WorkspaceListResponse,
  WorkspacePaginationMeta,
  GetWorkspacesParams,
  CreateWorkspaceDto,
  UpdateWorkspaceDto,
  AssignUserToWorkspaceDto,
  SearchWorkspaceTranscriptsParams,
  WorkspaceTranscriptSearchItem,
  WorkspaceTranscriptSearchResponse,
} from "./types";

export const workspaceService = {
  // Tìm kiếm transcript gần đúng theo token người dùng và tùy chọn lọc theo ngày - GET /workspaces/transcripts/search
  async searchTranscripts(
    params: SearchWorkspaceTranscriptsParams
  ): Promise<WorkspaceTranscriptSearchResponse> {
    const validated = searchWorkspaceTranscriptsSchema.parse(params);
    const cleanParams: Record<string, string> = {
      q: validated.q,
      startDate: validated.startDate,
      endDate: validated.endDate,
    };
    if (validated.date) {
      cleanParams.date = validated.date;
    }

    const response = await apiClient.get<WorkspaceTranscriptSearchResponse>(
      API_ENDPOINTS.WORKSPACES.SEARCH_TRANSCRIPTS,
      { params: cleanParams }
    );

    const rawList = Array.isArray(response)
      ? response
      : Array.isArray((response as unknown as { data?: unknown })?.data)
      ? ((response as unknown as { data: WorkspaceTranscriptSearchItem[] }).data)
      : [];

    return rawList.map((item) => ({
      ...item,
      meetingInformationId: item.meetingInformationId ?? item["meeting-information-id"],
      meetingInformationName: item.meetingInformationName ?? item["meeting-information-name"],
      workspaceId: item.workspaceId ?? item["workspaces-id"],
      workspaceName: item.workspaceName ?? item["workspaces-name"],
    }));
  },

  // Lấy tất cả Workspace kèm danh sách người dùng (Hỗ trợ phân trang page, limit) - GET /workspaces
  async getAll(params?: GetWorkspacesParams): Promise<WorkspaceListResponse> {
    // Nếu không truyền params (các modal/dashboard cần toàn bộ danh sách), gửi limit lớn (100) để lấy trọn vẹn
    const requestParams = params ?? { page: 1, limit: 100 };

    const response = await apiClient.get<unknown>(
      API_ENDPOINTS.WORKSPACES.BASE,
      { params: requestParams }
    );

    let workspaceList: Workspace[] = [];
    let meta: WorkspacePaginationMeta = {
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
      if (Array.isArray(res.data)) {
        workspaceList = [...(res.data as Workspace[])];
        const rawMeta = (res.meta || {}) as Record<string, unknown>;
        const total = (rawMeta.total as number) ?? workspaceList.length;
        const page = (rawMeta.page as number) ?? (requestParams.page || 1);
        const limit = (rawMeta.limit as number) ?? (requestParams.limit || 20);
        const totalPages =
          (rawMeta.totalPages as number) ?? Math.max(1, Math.ceil(total / limit));
        meta = {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: Boolean(rawMeta.hasNextPage ?? page < totalPages),
          hasPrevPage: Boolean(rawMeta.hasPrevPage ?? page > 1),
        };
      } else if (Array.isArray(rawData)) {
        workspaceList = [...(rawData as Workspace[])];
        const rawMeta = ((rawData as unknown as Record<string, unknown>).meta ||
          {}) as Record<string, unknown>;
        const total = (rawMeta.total as number) ?? workspaceList.length;
        const page = (rawMeta.page as number) ?? (requestParams.page || 1);
        const limit =
          (rawMeta.limit as number) ??
          (requestParams.limit || workspaceList.length || 20);
        const totalPages =
          (rawMeta.totalPages as number) ?? Math.max(1, Math.ceil(total / limit));
        meta = {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: Boolean(rawMeta.hasNextPage ?? page < totalPages),
          hasPrevPage: Boolean(rawMeta.hasPrevPage ?? page > 1),
        };
      } else if (Array.isArray(res.items)) {
        workspaceList = [...(res.items as Workspace[])];
        const total = (res.total as number) ?? workspaceList.length;
        const page = requestParams.page || 1;
        const limit = requestParams.limit || 20;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        meta = {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        };
      }
    }

    // Nếu caller không truyền params (muốn lấy toàn bộ workspace) và server vẫn còn trang kế tiếp:
    if (!params && meta.totalPages > 1) {
      try {
        const remainingPagePromises = [];
        for (let p = 2; p <= meta.totalPages; p++) {
          remainingPagePromises.push(
            apiClient.get<unknown>(API_ENDPOINTS.WORKSPACES.BASE, {
              params: { page: p, limit: meta.limit },
            })
          );
        }
        const remainingResponses = await Promise.all(remainingPagePromises);
        for (const resItem of remainingResponses) {
          const raw = resItem as unknown;
          if (Array.isArray(raw)) {
            workspaceList.push(...(raw as Workspace[]));
          } else if (raw && typeof raw === "object") {
            const rawObj = raw as Record<string, unknown>;
            if (Array.isArray(rawObj.data)) {
              workspaceList.push(...(rawObj.data as Workspace[]));
            } else if (Array.isArray(rawObj.items)) {
              workspaceList.push(...(rawObj.items as Workspace[]));
            }
          }
        }

        const seenIds = new Set<string>();
        workspaceList = workspaceList.filter((w) => {
          if (!w.id) return true;
          if (seenIds.has(w.id)) return false;
          seenIds.add(w.id);
          return true;
        });

        meta = {
          total: workspaceList.length,
          page: 1,
          limit: workspaceList.length,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        };
      } catch (err) {
        console.warn("Could not fetch remaining workspace pages, returning page 1", err);
      }
    }

    return Object.assign([...workspaceList], {
      data: workspaceList,
      meta,
    }) as WorkspaceListResponse;
  },

  // Lấy danh sách Workspace của người dùng hiện tại - GET /workspaces/my-workspaces
  async getMyWorkspaces(params?: GetWorkspacesParams): Promise<WorkspaceListResponse> {
    const response = await apiClient.get<WorkspaceListResponse>(
      API_ENDPOINTS.WORKSPACES.MY_WORKSPACES,
      params ? { params } : undefined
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
