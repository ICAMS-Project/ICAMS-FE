import type { AudioUpload } from "../audio-uploads/types";

export interface Speaker {
  id: number;
  fullName: string;
  email: string;
  speakerType?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AudioUploadSpeaker {
  audioUploadId: number;
  speakerId: number;
  speaker?: Speaker;
  audioUpload?: AudioUpload;
  createdAt: string;
}

export interface AssignSpeakerDto {
  audioUploadId: number;
  speakerId: number;
}
