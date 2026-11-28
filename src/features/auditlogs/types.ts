export type AuditLogLevel = "INFO" | "WARN" | "ERROR" | string;

export interface AuditLogUser {
  id: string;
  name: string;
  email: string;
}

export interface AuditLogDetail {
  request?: unknown;
  response?: unknown;
}

export interface AuditLogItem {
  seq: string;
  id: string;
  time: string;
  level: AuditLogLevel;
  message: string;
  method: string;
  path: string;
  statusCode: number;
  action: string;
  tableName: string | null;
  recordId: string | null;
  user: AuditLogUser | null;
  detail: AuditLogDetail | null;
}

export interface AuditLogsCursor {
  newest: string | null;
  oldest: string | null;
}

export interface AuditLogsResponse {
  logs: AuditLogItem[];
  cursor: AuditLogsCursor;
  hasMore: boolean;
}

export interface GetAuditLogsParams {
  since?: string;
  before?: string;
  limit?: number;
  userId?: string;
  action?: string;
  tableName?: string;
  method?: string;
}
