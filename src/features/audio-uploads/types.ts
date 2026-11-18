export interface StorageObject {
  id: number;
  bucketName: string;
  objectKey: string;
  originalFileName: string;
  fileType: string | null;
  mimeType: string;
  fileSize: string;
  uploadedBy: string | null;
  createdAt: string;
}

export interface AudioUpload {
  id: string | number;
  storageObjectId?: string | number;
  storageObject?: StorageObject;
  durationSeconds?: number;
  processingStatus?: string;
  uploadedAt?: string;
  url?: string;
  meetingId?: string;
}

export interface AudioUploadPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface GetAudioUploadsParams {
  meetingId?: string;
  id?: string;
  page?: number;
  limit?: number;
}

export type AudioUploadListResponse = AudioUpload[] & {
  meta?: AudioUploadPaginationMeta;
};

export interface UploadAudioMeetingDto {
  file: File;
  meetingId?: string;
}

export interface UploadAudioProgressEvent {
  progress?: number;
  percentage?: number;
  percent?: number;
  message?: string;
  step?: number;
  stage?: string;
  status?: string;
  isComplete?: boolean;
  data?: unknown;
}
