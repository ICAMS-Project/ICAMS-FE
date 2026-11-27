export interface MeetingMinutesPdfResponse {
  success?: boolean;
  message?: string;
  url?: string | null;
  downloadUrl?: string | null;
  pdfUrl?: string | null;
  filename?: string;
  meetingInformationId?: string;
  meetingMinuteId?: string;
  meetingTitle?: string;
  version?: number;
  storageObjectId?: string;
  bucketName?: string;
  objectKey?: string;
  fileSize?: number;
}

export interface GetMeetingPdfParams {
  meetingInformationId: string;
  format?: "json" | string;
  redirect?: boolean;
}

export interface PdfPreviewState {
  selectedMeetingInformationId: string;
  activePdf: MeetingMinutesPdfResponse | null;
  isPreviewOpen: boolean;
}
