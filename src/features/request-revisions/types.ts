import type { CurrentUser } from "../auth/types";
import type { User } from "../users/types";
import type { MeetingRecord } from "../meeting-records/types";

export type RequestRevisionStatus =
  | "pending"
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
  meetingRecordId: string;
  managerId: string;
  secretaryId: string;
  status: RequestRevisionStatus;
  createdAt?: string;
  updatedAt?: string;

  // Relations if populated
  meetingRecord?: RequestRevisionMeeting | MeetingRecord;
  manager?: RequestRevisionUser | CurrentUser | User;
  secretary?: RequestRevisionUser | CurrentUser | User;
}

export type RequestRevisionListResponse = RequestRevision[];

export interface GetRequestRevisionsQueryParams {
  meetingRecordId?: string;
  status?: RequestRevisionStatus | string;
}

export interface CreateRequestRevisionDto {
  content?: string;
  meetingRecordId: string;
  managerId: string;
  secretaryId: string;
  status?: RequestRevisionStatus;
}

export interface UpdateRequestRevisionDto {
  content?: string;
  meetingRecordId?: string;
  managerId?: string;
  secretaryId?: string;
  status?: RequestRevisionStatus;
}

export interface RequestRevisionStats {
  total: number;
  pending: number;
  inProgress: number;
  approved: number;
  rejected: number;
  completed: number;
}
