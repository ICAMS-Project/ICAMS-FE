import type { CurrentUser } from "../auth/types";
import type { User } from "../users/types";
import type { MeetingMinute } from "../meeting-minutes/types";

export type MeetingRole = "Manager" | "Participant" | "Secretary" | string;

export type MeetingRecordStatus = "active" | "inactive" | string;

export interface MeetingRecordUser {
  meetingId?: string;
  meetingInformationId?: string;
  userId: string;
  meetingRole: MeetingRole;
  joinedAt?: string;
  user?: CurrentUser | User;
}

export interface MeetingRecordWorkspace {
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

export interface MeetingRecord {
  id: string;
  title: string;
  status: MeetingRecordStatus;
  scheduledStart: string;
  description?: string;
  creatorId?: string;
  creator?: CurrentUser | User;
  workspaceId: string;
  workspace?: MeetingRecordWorkspace;
  createdAt?: string;
  updatedAt?: string;
  meetingUsers?: MeetingRecordUser[];
  meetingRecordUsers?: MeetingRecordUser[];
  users?: MeetingRecordUser[];

  // Audio links & storage from new backend API
  downloadUrl?: string | null;
  url?: string | null;
  fileUrl?: string | null;
  audioUrl?: string | null;
  storageObject?: MeetingStorageObject | null;
  audioUploads?: MeetingAudioUpload[];

  // Versioned meeting minutes & PDFs from GET /meeting-records/{id}
  meetingMinutes?: MeetingMinute[];
  latestMeetingMinute?: MeetingMinute | null;
}

export interface MeetingRecordWithUsers extends MeetingRecord {
  meetingUsers: MeetingRecordUser[];
}

export type MeetingRecordListResponse = MeetingRecord[];

export interface CreateMeetingRecordDto {
  title?: string;
  scheduledStart?: string;
  description?: string;
  workspaceId: string;
}

export interface UpdateMeetingRecordDto {
  title?: string;
  scheduledStart?: string;
  description?: string;
  workspaceId?: string;
}

export interface AddMeetingRecordUserDto {
  userId: string;
  meetingRole?: MeetingRole;
}
