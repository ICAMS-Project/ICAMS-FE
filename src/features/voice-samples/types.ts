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

export interface VoiceSampleUser {
  id?: string | number;
  fullName?: string;
  email?: string;
  role?: string | { id?: string | number; name?: string } | null;
  isActive?: string;
  avatarUrl?: string;
}

export interface VoiceSample {
  id: string | number;
  durationSeconds?: number;
  sampleStatus: string;
  isDefault?: boolean;
  downloadUrl?: string;
  embedding?: string | null;
  storageObjectId?: string | number;
  storageObject?: StorageObject;
  userId?: string;
  user?: CurrentUser | VoiceSampleUser;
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

export interface VoiceSamplePaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface GetVoiceSamplesParams {
  page?: number;
  limit?: number;
}

export type Profile = VoiceSample;
export type VoiceSampleListResponse = VoiceSample[] & {
  meta?: VoiceSamplePaginationMeta;
};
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

export interface MyVoiceProfileResponse {
  id: string;
  userId?: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string | null;
  isActive?: string;
  createdAt?: string;
  updatedAt?: string;
  role?: {
    id: string;
    name: string;
    isActive: string;
  };
  systemRole?: string;
  defaultVoiceProfile?: VoiceSample | null;
  voiceProfiles?: VoiceSample[];
  profiles?: VoiceSample[];
  totalVoiceProfiles?: number;
}

export interface UploadVoiceSampleDto {
  file: File;
  userId?: string;
  speakerId?: string | number;
  sse?: boolean;
  oldProfileId?: string | number;
  oldProfileIds?: (string | number)[];
}
