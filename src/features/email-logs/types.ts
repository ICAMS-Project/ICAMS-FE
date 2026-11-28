export interface EmailLogMeetingMinutes {
  id: string;
  title?: string;
  participants?: string;
  summary?: string;
  conclusions?: string;
  status?: string;
  generatedAt?: string;
  audioUploadId?: string;
  meetingId?: string;
  version?: number;
  pdfStorageId?: string;
}

export interface EmailLog {
  id: string;
  receiverEmail: string | null;
  sendStatus: string | null;
  sentAt: string;
  meetingMinutes?: EmailLogMeetingMinutes | null;
  meetingMinutesId?: string | null;
}

export interface EmailLogsPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface GetEmailLogsParams {
  meetingMinutesId?: string;
  page?: number;
  limit?: number;
}

export interface EmailLogsListResponse {
  data: EmailLog[];
  meta: EmailLogsPaginationMeta;
}

export interface CreateEmailLogDto {
  receiverEmail: string;
  sendStatus: string;
  meetingMinutesId: string;
}

export interface UpdateEmailLogDto {
  receiverEmail?: string;
  sendStatus?: string;
  meetingMinutesId?: string;
}
