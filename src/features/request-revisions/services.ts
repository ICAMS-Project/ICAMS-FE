import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  RequestRevision,
  RequestRevisionListResponse,
  GetRequestRevisionsQueryParams,
  CreateRequestRevisionDto,
  UpdateRequestRevisionDto,
} from "./types";

export const requestRevisionService = {
  // GET /request-revisions - Lấy danh sách tất cả các yêu cầu chỉnh sửa biên bản (Hỗ trợ lọc theo meetingRecordId hoặc status)
  async getAll(
    params?: GetRequestRevisionsQueryParams
  ): Promise<RequestRevisionListResponse> {
    const response: any = await apiClient.get<RequestRevisionListResponse>(
      API_ENDPOINTS.REQUEST_REVISIONS.BASE,
      {
        params: {
          meetingRecordId: params?.meetingRecordId || undefined,
          status: params?.status || undefined,
        },
      }
    );

    const list = Array.isArray(response)
      ? response
      : response?.data || response?.revisions || response?.requestRevisions || [];

    return (list as any[]).map((item) => item?.requestRevision || item?.revision || item);
  },

  // GET /request-revisions/{id} - Lấy chi tiết một yêu cầu chỉnh sửa theo ID
  async getById(id: string): Promise<RequestRevision> {
    const response: any = await apiClient.get<RequestRevision>(
      API_ENDPOINTS.REQUEST_REVISIONS.BY_ID(id)
    );
    return (
      response?.data ||
      response?.revision ||
      response?.requestRevision ||
      response
    ) as RequestRevision;
  },

  // POST /request-revisions - Tạo mới một yêu cầu chỉnh sửa biên bản (Request Revision)
  async create(data: CreateRequestRevisionDto): Promise<RequestRevision> {
    const response: any = await apiClient.post<RequestRevision>(
      API_ENDPOINTS.REQUEST_REVISIONS.BASE,
      {
        content: data.content ?? "",
        meetingRecordId: data.meetingRecordId,
        managerId: data.managerId,
        secretaryId: data.secretaryId,
        status: data.status || "pending",
      }
    );
    return (
      response?.data ||
      response?.revision ||
      response?.requestRevision ||
      response
    ) as RequestRevision;
  },

  // PATCH /request-revisions/{id} - Cập nhật một yêu cầu chỉnh sửa theo ID
  async update(
    id: string,
    data: UpdateRequestRevisionDto
  ): Promise<RequestRevision> {
    const response: any = await apiClient.patch<RequestRevision>(
      API_ENDPOINTS.REQUEST_REVISIONS.BY_ID(id),
      data
    );
    return (
      response?.data ||
      response?.revision ||
      response?.requestRevision ||
      response
    ) as RequestRevision;
  },

  // DELETE /request-revisions/{id} - Xóa một yêu cầu chỉnh sửa theo ID
  async delete(id: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.REQUEST_REVISIONS.BY_ID(id));
  },
};
