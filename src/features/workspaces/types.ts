import type { CurrentUser } from "../auth/types";
import type { WorkspaceFormData } from "./schema";

export type WorkspaceRole = "member" | "Mana" | "admin" | "owner" | string;

export interface WorkspaceUser {
  workspaceId: string;
  userId: string;
  workspaceRole: WorkspaceRole;
  joinedAt: string;
  user?: CurrentUser;
}

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  isActive: "active" | "inactive" | string;
  createdAt: string;
  workspaceUsers?: WorkspaceUser[];
}

export interface WorkspacePaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface GetWorkspacesParams {
  page?: number;
  limit?: number;
}

export type WorkspaceListResponse = Workspace[] & {
  data?: Workspace[];
  meta?: WorkspacePaginationMeta;
};

export interface CreateWorkspaceDto {
  name: string;
  description?: string;
  isActive?: "active" | "inactive" | string;
}

export interface UpdateWorkspaceDto {
  name?: string;
  description?: string;
  isActive?: "active" | "inactive" | string;
}

export interface AssignUserToWorkspaceDto {
  userId: string;
  role: WorkspaceRole;
}

export interface WorkspaceFormProps {
  defaultValues?: Partial<WorkspaceFormData>;
  onSubmit: (data: WorkspaceFormData) => void;
  isPending?: boolean;
  submitLabel?: string;
}

export interface SearchWorkspaceTranscriptsParams {
  /** Từ khóa tìm kiếm trong transcript (bắt buộc) */
  q: string;
  /** Lọc theo ngày cụ thể (YYYY-MM-DD). Để trống nếu không muốn lọc ngày. */
  date?: string;
  /** Ngày bắt đầu lọc khoảng thời gian (YYYY-MM-DD) */
  startDate?: string;
  /** Ngày kết thúc lọc khoảng thời gian (YYYY-MM-DD) */
  endDate?: string;
}

export interface WorkspaceTranscriptSearchItem {
  id: string;
  transcriptText: string;
  createdAt: string;
  audioSegmentId: string;
  audioUploadId: string;
  startTime: number;
  endTime: number;
  person: string;
  confidenceScore: number;
  relevanceScore: number;
  "meeting-information-id": string;
  "meeting-information-name": string;
  "workspaces-id": string;
  "workspaces-name": string;
  // Các trường chuẩn hóa camelCase hỗ trợ truy cập thuận tiện ở UI
  meetingInformationId?: string;
  meetingInformationName?: string;
  workspaceId?: string;
  workspaceName?: string;
}

export type WorkspaceTranscriptSearchResponse = WorkspaceTranscriptSearchItem[];
