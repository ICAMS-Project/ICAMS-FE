import type { AudioUpload } from "@/features/audio-uploads/types";

export interface ActionItem {
  id: string | number;
  meetingMinutesId?: string | number;
  description: string;
  personResponsible?: string | null;
  startTime?: string | null;
  deadline?: string | null;
  status: string; // "pending" | "completed" | string
  createdAt?: string;
}

export interface MeetingMinuteMeeting {
  id: string;
  title: string;
  status?: string;
  scheduledStart?: string;
  createdAt?: string;
  description?: string;
  updatedAt?: string;
  creatorId?: string;
  workspaceId?: string;
}

export interface MeetingMinutePdfStorage {
  id: string;
  bucketName?: string;
  objectKey?: string;
  originalFileName?: string;
  fileType?: string;
  fileSize?: number;
  createdAt?: string;
  url?: string | null;
  downloadUrl?: string | null;
}

export interface MeetingMinuteKeyDecisionItem {
  id?: string;
  content: string;
  createdAt?: string;
  transcripts?: unknown[];
}

export interface MeetingMinute {
  id: string | number;
  audioUploadId: string | number;
  audioUpload?: AudioUpload;
  meetingId?: string;
  meeting?: MeetingMinuteMeeting;
  title: string;
  participants: string;
  summary: string;
  keyDecisions: string | MeetingMinuteKeyDecisionItem[];
  conclusions: string;
  status: string;
  generatedAt: string;
  actionItems: ActionItem[];
  version?: number;
  pdfStorageId?: string | null;
  pdfUrl?: string | null;
  url?: string | null;
  downloadUrl?: string | null;
  pdfStorage?: MeetingMinutePdfStorage | null;
}

export interface UpdateMeetingMinuteKeyDecisionDto {
  content: string;
  transcriptIds?: string[];
}

export interface UpdateMeetingMinuteActionItemDto {
  description: string;
  personResponsible?: string | null;
  startTime?: string | null;
  deadline?: string | null;
  status: string;
  transcriptIds?: string[];
}

export interface UpdateMeetingMinuteDto {
  audioUploadId?: string | number;
  meetingId?: string;
  title?: string;
  participants?: string;
  summary?: string;
  keyDecisions?: string | UpdateMeetingMinuteKeyDecisionDto[];
  conclusions?: string;
  status?: string;
  version?: number;
  pdfStorageId?: string;
  actionItems?: UpdateMeetingMinuteActionItemDto[];
}

export interface MeetingMinutesSummaryPayload {
  "audio-upload-id": string;
}

export interface MeetingMinutesSummaryEvent {
  event: "start" | "progress" | "complete" | "error";
  stage?: string;
  percent?: number;
  message?: string;
  timestamp?: string;
  data?: {
    status?: string;
    success?: boolean;
    message?: string;
    audioUploadId?: string;
    audio_upload_id?: string;
    meetingId?: string;
    meeting_id?: string;
    alreadyCompleted?: boolean;
    title?: string;
    participants?: string;
    summary?: string;
    keyDecisions?: string;
    key_decisions?: string;
    conclusions?: string;
    meeting_minutes?: MeetingMinute;
    meetingMinutes?: MeetingMinute;
    action_items?: ActionItem[];
    actionItems?: ActionItem[];
    action_items_count?: number;
    actionItemsCount?: number;
    completedAt?: string;
    [key: string]: unknown;
  };
}
