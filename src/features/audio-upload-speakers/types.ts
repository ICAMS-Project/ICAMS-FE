import type { Speaker } from "../speakers/types";
import type { AudioUpload } from "../audio-uploads/types";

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
