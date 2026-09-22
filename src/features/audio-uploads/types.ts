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
  id: number;
  storageObjectId: number;
  storageObject: StorageObject;
  durationSeconds: number;
  processingStatus: string;
  uploadedAt: string;
  url: string;
}

export type AudioUploadListResponse = AudioUpload[];

export interface UploadAudioMeetingDto {
  file: File;
}
