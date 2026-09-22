import type { Speaker } from "../speakers/types";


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

export interface VoiceSample {
  id: number;
  speakerId: number;
  speaker: Speaker;
  storageObjectId: number;
  storageObject: StorageObject;
  durationSeconds: number;
  sampleStatus: string;
  embedding: string | null;
  createdAt: string;
  url: string;
}

export type VoiceSampleListResponse = VoiceSample[];

export interface UploadVoiceSampleDto {
  speakerId: number | string;
  file: File;
}
