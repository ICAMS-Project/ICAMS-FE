import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type { AuditLogsResponse, GetAuditLogsParams } from "./types";

export const auditLogService = {
  // Lấy danh sách audit logs theo cursor (since / before) và bộ lọc - GET /audit-logs
  async getLogs(params?: GetAuditLogsParams): Promise<AuditLogsResponse> {
    const cleanParams: Record<string, string | number> = {};
    if (params?.since) cleanParams.since = params.since;
    if (params?.before) cleanParams.before = params.before;
    if (params?.limit) cleanParams.limit = params.limit;
    if (params?.userId) cleanParams.userId = params.userId;
    if (params?.action) cleanParams.action = params.action;
    if (params?.tableName) cleanParams.tableName = params.tableName;
    if (params?.method) cleanParams.method = params.method;

    const response = await apiClient.get<AuditLogsResponse>(
      API_ENDPOINTS.AUDIT_LOGS?.LIST || "/audit-logs",
      { params: cleanParams }
    );
    return response as unknown as AuditLogsResponse;
  },
};
