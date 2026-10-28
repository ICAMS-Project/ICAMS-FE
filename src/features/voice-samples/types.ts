import type { CurrentUser } from "../auth/types";

export interface StorageObject {
  id: string | number;
  bucketName?: string;
  objectKey?: string;
  originalFileName?: string;
  fileType?: string | null;
  mimeType?: string;
  fileSize?: string;
  uploadedBy?: string | null;
  createdAt?: string;
}

export interface VoiceSample {
  id: string | number;
  durationSeconds?: number;
  sampleStatus: string;
  embedding?: string | null;
  storageObjectId?: string | number;
  storageObject?: StorageObject;
  userId?: string;
  user?: CurrentUser;
  // Compatibility with previous UI components
  speakerId?: number | string;
  speaker?: {
    id?: number | string;
    fullName?: string;
    email?: string;
    speakerType?: string;
  };
  createdAt: string;
  updatedAt?: string;
  url?: string;
}

export type Profile = VoiceSample;
export type VoiceSampleListResponse = VoiceSample[];
export type ProfileListResponse = Profile[];

export interface CreateProfileDto {
  durationSeconds?: number;
  embedding?: string;
  sampleStatus?: string;
  storageObjectId?: string;
  userId?: string;
}

export interface UpdateProfileDto {
  durationSeconds?: number;
  embedding?: string;
  sampleStatus?: string;
  storageObjectId?: string;
  userId?: string;
}

export interface UploadVoiceSampleDto {
  file: File;
  userId?: string;
  speakerId?: string | number;
  sse?: boolean;
  oldProfileId?: string | number;
  oldProfileIds?: (string | number)[];
}
