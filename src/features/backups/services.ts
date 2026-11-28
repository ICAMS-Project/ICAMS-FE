import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  BackupListResponse,
  BackupRunResponse,
  BackupStatusResponse,
} from "./types";

export const backupService = {
  // Lấy danh sách các bản backup trên S3 (mới nhất trước) - GET /backups
  async getBackups(limit = 100): Promise<BackupListResponse> {
    const response = await apiClient.get<BackupListResponse>(
      API_ENDPOINTS.BACKUPS.LIST,
      { params: { limit } }
    );
    return response as unknown as BackupListResponse;
  },

  // Lấy trạng thái lịch & tiến trình backup - GET /backups/status
  async getStatus(): Promise<BackupStatusResponse> {
    const response = await apiClient.get<BackupStatusResponse>(
      API_ENDPOINTS.BACKUPS.STATUS
    );
    return response as unknown as BackupStatusResponse;
  },

  // Kích hoạt backup thủ công chạy nền - POST /backups/run (202)
  async runBackup(): Promise<BackupRunResponse> {
    const response = await apiClient.post<BackupRunResponse>(
      API_ENDPOINTS.BACKUPS.RUN
    );
    return response as unknown as BackupRunResponse;
  },

  // Tải file backup (.dump) - GET /backups/download?key=...
  async downloadBackup(key: string, fileName?: string): Promise<void> {
    const blob = (await apiClient.get<Blob>(API_ENDPOINTS.BACKUPS.DOWNLOAD, {
      params: { key },
      responseType: "blob",
    })) as unknown as Blob;

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName || key.split("/").pop() || "backup.dump";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
