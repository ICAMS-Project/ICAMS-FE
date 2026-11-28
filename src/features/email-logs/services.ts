import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  CreateEmailLogDto,
  EmailLog,
  EmailLogsListResponse,
  GetEmailLogsParams,
  UpdateEmailLogDto,
} from "./types";

export const emailLogsService = {
  async getAll(params?: GetEmailLogsParams): Promise<EmailLogsListResponse> {
    const query: Record<string, string | number> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
    };
    if (params?.meetingMinutesId?.trim()) {
      query.meetingMinutesId = params.meetingMinutesId.trim();
    }

    const res = await apiClient.get<EmailLogsListResponse>(
      API_ENDPOINTS.EMAIL_LOGS.BASE,
      { params: query }
    );

    const payload = res as unknown as {
      data?: EmailLog[] | { data?: EmailLog[]; meta?: EmailLogsListResponse["meta"] };
      meta?: EmailLogsListResponse["meta"];
    };

    const items = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray((payload?.data as { data?: EmailLog[] } | undefined)?.data)
      ? ((payload.data as { data: EmailLog[] }).data)
      : Array.isArray(res)
      ? (res as unknown as EmailLog[])
      : [];

    const rawMeta =
      payload?.meta ||
      (payload?.data as { meta?: EmailLogsListResponse["meta"] } | undefined)?.meta;

    const total = Number(rawMeta?.total ?? items.length);
    const page = Number(rawMeta?.page ?? query.page);
    const limit = Number(rawMeta?.limit ?? query.limit);
    const totalPages = Number(
      rawMeta?.totalPages ?? Math.max(1, Math.ceil(total / Math.max(1, limit)))
    );

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: Boolean(rawMeta?.hasNextPage ?? page < totalPages),
        hasPrevPage: Boolean(rawMeta?.hasPrevPage ?? page > 1),
      },
    };
  },

  async getById(id: string): Promise<EmailLog> {
    const res = await apiClient.get<EmailLog>(
      API_ENDPOINTS.EMAIL_LOGS.BY_ID(id)
    );
    const payload = res as unknown as { data?: EmailLog };
    return (payload?.data && "id" in payload.data ? payload.data : res) as EmailLog;
  },

  async create(data: CreateEmailLogDto): Promise<EmailLog> {
    const res = await apiClient.post<EmailLog>(
      API_ENDPOINTS.EMAIL_LOGS.BASE,
      data
    );
    return res as unknown as EmailLog;
  },

  async update(id: string, data: UpdateEmailLogDto): Promise<EmailLog> {
    const res = await apiClient.patch<EmailLog>(
      API_ENDPOINTS.EMAIL_LOGS.BY_ID(id),
      data
    );
    return res as unknown as EmailLog;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.EMAIL_LOGS.BY_ID(id));
  },
};
