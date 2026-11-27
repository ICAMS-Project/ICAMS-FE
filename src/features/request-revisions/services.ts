import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  RequestRevision,
  RequestRevisionListResponse,
  RequestRevisionPaginationMeta,
  GetRequestRevisionsQueryParams,
  CreateRequestRevisionDto,
  UpdateRequestRevisionDto,
} from "./types";

type RequestRevisionEnvelope = {
  data?: RequestRevision;
  revision?: RequestRevision;
  requestRevision?: RequestRevision;
};

const unwrapRevisionResponse = (response: unknown): RequestRevision => {
  const obj = response as RequestRevisionEnvelope | undefined;
  return (obj?.data || obj?.revision || obj?.requestRevision || response) as RequestRevision;
};

const buildUpdateRevisionPayload = (
  data: UpdateRequestRevisionDto
): Record<string, unknown> => {
  const payload: Record<string, unknown> = {};
  const resolvedMeetingInformationId = data.meetingInformationId || data.meetingId;
  const resolvedMeetingId = data.meetingId || data.meetingInformationId;

  if (resolvedMeetingInformationId) payload.meetingInformationId = resolvedMeetingInformationId;
  if (resolvedMeetingId) payload.meetingId = resolvedMeetingId;
  if (data.content !== undefined) payload.content = data.content;
  if (data.managerId) payload.managerId = data.managerId;
  if (data.secretaryId) payload.secretaryId = data.secretaryId;
  if (data.status !== undefined) payload.status = data.status;

  if (Array.isArray(data.emails)) {
    const normalizedEmails = Array.from(
      new Set(data.emails.map((email) => email.trim().toLowerCase()).filter(Boolean))
    );
    if (normalizedEmails.length > 0 || data.status === "yes") {
      payload.emails = normalizedEmails;
    }
  }

  return payload;
};

const extractRevisionListAndMeta = (
  response: unknown
): { items: RequestRevision[]; meta?: Partial<RequestRevisionPaginationMeta> } => {
  const resObj = response as {
    data?: unknown[];
    revisions?: unknown[];
    requestRevisions?: unknown[];
    meta?: Partial<RequestRevisionPaginationMeta>;
  };
  const rawList = Array.isArray(response)
    ? response
    : resObj?.data || resObj?.revisions || resObj?.requestRevisions || [];

  const items = (
    rawList as Array<{ requestRevision?: RequestRevision; revision?: RequestRevision } & RequestRevision>
  ).map((item) => item?.requestRevision || item?.revision || item);

  return { items, meta: resObj?.meta };
};

export const requestRevisionService = {
  // GET /request-revisions - Lấy danh sách tất cả các yêu cầu chỉnh sửa biên bản (tự động lấy đủ các trang nếu không truyền page)
  async getAll(
    params?: GetRequestRevisionsQueryParams
  ): Promise<RequestRevisionListResponse> {
    const fetchPage = async (page: number, limit: number) => {
      const response = await apiClient.get<RequestRevisionListResponse>(
        API_ENDPOINTS.REQUEST_REVISIONS.BASE,
        {
          params: {
            meetingInformationId: params?.meetingInformationId || undefined,
            status: params?.status || undefined,
            page,
            limit,
          },
        }
      );
      return extractRevisionListAndMeta(response);
    };

    if (params?.page !== undefined || params?.limit !== undefined) {
      const reqPage = params.page ?? 1;
      const reqLimit = params.limit ?? 10;
      const { items, meta: rawMeta } = await fetchPage(reqPage, reqLimit);
      const result = [...items] as RequestRevisionListResponse;
      if (rawMeta) {
        const total = Number(rawMeta.total ?? result.length);
        const page = Number(rawMeta.page ?? reqPage);
        const limit = Number(rawMeta.limit ?? reqLimit);
        const totalPages = Number(
          rawMeta.totalPages ?? Math.max(1, Math.ceil(total / Math.max(1, limit)))
        );
        result.meta = {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: Boolean(rawMeta.hasNextPage ?? page < totalPages),
          hasPrevPage: Boolean(rawMeta.hasPrevPage ?? page > 1),
        } as RequestRevisionPaginationMeta;
      }
      return result;
    }

    const pageSize = params?.limit ?? 50;
    const first = await fetchPage(1, pageSize);
    const allItems = [...first.items];

    const totalPages = first.meta?.totalPages ?? 1;
    let hasNext = Boolean(first.meta?.hasNextPage) || totalPages > 1;
    let currentPage = 2;

    while (hasNext && currentPage <= 50) {
      const next = await fetchPage(currentPage, pageSize);
      if (next.items.length === 0) break;
      allItems.push(...next.items);
      const nextTotalPages = next.meta?.totalPages ?? totalPages;
      hasNext = Boolean(next.meta?.hasNextPage) || currentPage < nextTotalPages;
      currentPage += 1;
    }

    return allItems;
  },

  // GET /request-revisions/{id} - Lấy chi tiết một yêu cầu chỉnh sửa theo ID
  async getById(id: string): Promise<RequestRevision> {
    const response = await apiClient.get<RequestRevision>(
      API_ENDPOINTS.REQUEST_REVISIONS.BY_ID(id)
    );
    return unwrapRevisionResponse(response);
  },

  // POST /request-revisions - Tạo mới một yêu cầu chỉnh sửa biên bản (Request Revision)
  async create(data: CreateRequestRevisionDto): Promise<RequestRevision> {
    const response = await apiClient.post<RequestRevision>(
      API_ENDPOINTS.REQUEST_REVISIONS.BASE,
      {
        content: data.content ?? "",
        meetingInformationId: data.meetingInformationId,
        managerId: data.managerId,
        secretaryId: data.secretaryId,
        status: data.status || "pending",
        ...(Array.isArray(data.emails) ? { emails: data.emails } : {}),
      }
    );
    return unwrapRevisionResponse(response);
  },

  // PATCH /request-revisions/{id} - Cập nhật trạng thái yêu cầu (approved / rejected / yes kèm emails)
  async update(
    id: string,
    data: UpdateRequestRevisionDto
  ): Promise<RequestRevision> {
    const payload = buildUpdateRevisionPayload(data);
    const response = await apiClient.patch<RequestRevision>(
      API_ENDPOINTS.REQUEST_REVISIONS.BY_ID(id),
      payload
    );
    return unwrapRevisionResponse(response);
  },

  // DELETE /request-revisions/{id} - Xóa một yêu cầu chỉnh sửa theo ID
  async delete(id: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.REQUEST_REVISIONS.BY_ID(id));
  },
};
