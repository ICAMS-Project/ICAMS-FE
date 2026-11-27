export interface GuestMeetingInformationRef {
  id: string;
  title?: string;
  status?: string;
  scheduledStart?: string;
  createdAt?: string;
  description?: string;
  updatedAt?: string;
  creatorId?: string;
  workspaceId?: string;
}

export interface GuestMeetingStorageObject {
  id: string;
  bucketName?: string;
  objectKey?: string;
  originalFileName?: string;
  fileType?: string;
  fileSize?: number;
  url?: string | null;
  audioUrl?: string | null;
  downloadUrl?: string | null;
}

export interface GuestMeeting {
  id: string;
  meetingInformationId: string;
  name: string;
  email?: string | null;
  embedding?: string | null;
  note?: string | null;
  storageObjectId?: string | null;
  storageId?: string | null;
  audioUrl?: string | null;
  url?: string | null;
  downloadUrl?: string | null;
  linkAudio?: string | null;
  audioLink?: string | null;
  fileUrl?: string | null;
  storageObject?: GuestMeetingStorageObject | null;
  createdAt: string;
  deletedAt?: string | null;
  meetingInformation?: GuestMeetingInformationRef | null;
}

export interface GuestMeetingPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface GuestMeetingListResponse {
  data: GuestMeeting[];
  meta: GuestMeetingPaginationMeta;
}

export interface GetGuestMeetingsParams {
  meetingInformationId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateGuestMeetingDto {
  meetingInformationId: string;
  name: string;
  email?: string;
  note?: string;
  file?: File | null;
  sse?: boolean;
}

export interface UpdateGuestMeetingDto {
  meetingInformationId?: string;
  name?: string;
  email?: string;
  note?: string;
  file?: File | null;
  sse?: boolean;
}

export type GuestMeetingSseStage =
  | "idle"
  | "start"
  | "validating_request"
  | "uploading_voice_sample"
  | "received"
  | "converting_init"
  | "converting"
  | "converting_done"
  | "probing"
  | "converted"
  | "storage_init"
  | "storage_check"
  | "storage_uploading"
  | "storage_url"
  | "database_saving"
  | "profile_saving"
  | "ai_dispatch"
  | "ai_processing"
  | "ai_background"
  | "embedding_extracted"
  | "saving_to_database"
  | "completed"
  | "error"
  | string;

export interface GuestMeetingSseEvent {
  event?: "start" | "progress" | "complete" | "error" | string;
  stage?: GuestMeetingSseStage;
  percent?: number;
  progress?: number;
  percentage?: number;
  message?: string;
  data?: unknown;
  timestamp?: string;
}

export interface GuestMeetingSseCallbacks {
  onProgress?: (
    percent: number,
    message?: string,
    stage?: GuestMeetingSseStage,
    raw?: GuestMeetingSseEvent
  ) => void;
  onMessage?: (eventData: GuestMeetingSseEvent | string) => void;
  onComplete?: (guest: GuestMeeting, raw?: GuestMeetingSseEvent) => void;
  onError?: (error: Error) => void;
  signal?: AbortSignal;
}

export interface GuestMeetingUploadState {
  isProcessing: boolean;
  progress: number;
  stage: GuestMeetingSseStage;
  message: string;
  error: string | null;
  lastGuest: GuestMeeting | null;
}
