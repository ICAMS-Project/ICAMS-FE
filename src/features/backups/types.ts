export interface BackupItem {
  key: string;
  fileName: string;
  sizeBytes: number;
  sizeMB: number;
  lastModified: string;
  lastModifiedVN: string;
  manual: boolean;
}

export interface BackupListResponse {
  bucket: string;
  total: number;
  items: BackupItem[];
}

export interface BackupCurrentRun {
  trigger: "manual" | "schedule" | string;
  startedAt: string;
}

export interface BackupLastRun {
  trigger: "manual" | "schedule" | string;
  triggeredBy: string | null;
  startedAt: string;
  finishedAt: string;
  success: boolean;
  objectName: string | null;
  sizeBytes: number | null;
  purgedAuditLogs: number;
  error: string | null;
}

export interface BackupPgDumpInfo {
  path: string;
  version: number | string;
}

export interface BackupStatusResponse {
  enabled: boolean;
  time: string;
  timezone: string;
  nextRunAt: string | null;
  running: boolean;
  current: BackupCurrentRun | null;
  lastRun: BackupLastRun | null;
  bucket: string;
  pgDump: BackupPgDumpInfo | null;
  auditLogRetentionDays: number;
}

export interface BackupRunResponse extends BackupStatusResponse {
  started: boolean;
}
