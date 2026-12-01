import type { CurrentUser } from "../auth/types";
import type { User } from "../users/types";
import type { MeetingMinute } from "../meeting-minutes/types";

export type MeetingRole = "Manager" | "Participant" | "Secretary" | string;

export type MeetingInformationStatus = "active" | "inactive" | string;

export interface MeetingInformationUser {
  meetingId?: string;
  meetingInformationId?: string;
  userId: string;
  meetingRole: MeetingRole;
  joinedAt?: string;
  user?: CurrentUser | User;
}

export interface MeetingInformationWorkspace {
  id: string;
  name: string;
  description?: string;
  isActive: "active" | "inactive" | string;
  createdAt?: string;
}

export interface MeetingStorageObject {
  id: string | number;
  bucketName: string;
  objectKey: string;
  originalFileName: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
  downloadUrl?: string | null;
  url?: string | null;
  fileUrl?: string | null;
}

export interface MeetingAudioUpload {
  id: string;
  durationSeconds?: number;
  processingStatus?: "pending" | "completed" | "processing" | "failed" | string;
  uploadedAt?: string;
  storageObjectId?: string;
  downloadUrl?: string | null;
  url?: string | null;
  fileUrl?: string | null;
  storageObject?: MeetingStorageObject | null;
  uploadedBy?: CurrentUser | User | null;
}

export interface MeetingInformation {
  id: string;
  title: string;
  status: MeetingInformationStatus;
  scheduledStart: string;
  description?: string;
  creatorId?: string;
  creator?: CurrentUser | User;
  workspaceId: string;
  workspace?: MeetingInformationWorkspace;
  createdAt?: string;
  updatedAt?: string;
  meetingUsers?: MeetingInformationUser[];
  users?: MeetingInformationUser[];

  // Audio links & storage from new backend API
  downloadUrl?: string | null;
  url?: string | null;
  fileUrl?: string | null;
  audioUrl?: string | null;
  storageObject?: MeetingStorageObject | null;
  audioUploads?: MeetingAudioUpload[];

  // Versioned meeting minutes & PDFs from GET /meeting-information/{id}
  meetingMinutes?: MeetingMinute[];
  latestMeetingMinute?: MeetingMinute | null;
}

export interface MeetingInformationWithUsers extends MeetingInformation {
  meetingUsers: MeetingInformationUser[];
}

export type MeetingInformationListResponse = MeetingInformation[];

export interface GetMyMeetingsParams {
  workspaceId?: string;
  page?: number;
  limit?: number;
}

export interface MeetingInformationPaginationMeta {
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
}

export type MyMeetingsResponse = MeetingInformation[] & {
  data?: MeetingInformation[];
  meta?: MeetingInformationPaginationMeta;
};

export interface CreateMeetingInformationDto {
  title?: string;
  scheduledStart?: string;
  description?: string;
  workspaceId: string;
}

export interface UpdateMeetingInformationDto {
  title?: string;
  scheduledStart?: string;
  description?: string;
  workspaceId?: string;
}

export interface AddMeetingInformationUserDto {
  userId: string;
  meetingRole?: MeetingRole;
}
