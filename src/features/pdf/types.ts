export interface MeetingMinutesPdfResponse {
  success?: boolean;
  message?: string;
  url?: string | null;
  downloadUrl?: string | null;
  pdfUrl?: string | null;
  filename?: string;
  meetingRecordId?: string;
  meetingMinuteId?: string;
  meetingTitle?: string;
  version?: number;
  storageObjectId?: string;
  bucketName?: string;
  objectKey?: string;
  fileSize?: number;
}

export interface GetMeetingPdfParams {
  meetingRecordId: string;
  format?: "json" | string;
  redirect?: boolean;
}

export interface PdfPreviewState {
  selectedMeetingRecordId: string;
  activePdf: MeetingMinutesPdfResponse | null;
  isPreviewOpen: boolean;
}
