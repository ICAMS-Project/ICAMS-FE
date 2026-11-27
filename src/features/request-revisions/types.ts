import type { CurrentUser } from "../auth/types";
import type { User } from "../users/types";
import type { MeetingInformation } from "../meeting-information/types";

export type RequestRevisionStatus =
  | "pending"
  | "new"
  | "ok"
  | "waitting"
  | "in_progress"
  | "approved"
  | "rejected"
  | "completed"
  | "yes"
  | "no"
  | string;

export interface RequestRevisionUser {
  id: string;
  fullName?: string;
  email?: string;
  profilePicture?: string;
  role?: { name: string } | string;
}

export interface RequestRevisionMeeting {
  id: string;
  title: string;
  scheduledStart?: string;
  status?: string;
  workspaceId?: string;
  description?: string;
}

export interface RequestRevision {
  id: string;
  content: string;
  meetingInformationId: string;
  managerId: string;
  secretaryId: string;
  senderId?: string;
  reviewerId?: string;
  status: RequestRevisionStatus;
  emails?: string[] | null;
  createdAt?: string;
  updatedAt?: string;

  // Relations if populated
  meetingInformation?: RequestRevisionMeeting | MeetingInformation;
  manager?: RequestRevisionUser | CurrentUser | User;
  secretary?: RequestRevisionUser | CurrentUser | User;
  sender?: RequestRevisionUser | CurrentUser | User;
  reviewer?: RequestRevisionUser | CurrentUser | User;
}

export interface RequestRevisionPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export type RequestRevisionListResponse = RequestRevision[] & {
  meta?: RequestRevisionPaginationMeta;
};

export interface GetRequestRevisionsQueryParams {
  meetingInformationId?: string;
  status?: RequestRevisionStatus | string;
  page?: number;
  limit?: number;
}

export interface CreateRequestRevisionDto {
  content?: string;
  meetingInformationId: string;
  managerId: string;
  secretaryId: string;
  status?: RequestRevisionStatus;
  emails?: string[];
}

export interface UpdateRequestRevisionDto {
  content?: string;
  meetingInformationId?: string;
  meetingId?: string;
  managerId?: string;
  secretaryId?: string;
  status?: RequestRevisionStatus;
  emails?: string[];
}

export interface RequestRevisionStats {
  total: number;
  pending: number;
  inProgress: number;
  approved: number;
  rejected: number;
  completed: number;
}
