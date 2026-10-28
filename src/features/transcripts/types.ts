import type { AudioUpload } from "@/features/audio-uploads/types";
import type { AudioSegment } from "@/features/audio-segments/types";

export interface Transcript {
  id: string | number;
  audioUploadId: string | number;
  audioUpload?: AudioUpload;
  audioSegmentId: string | number;
  audioSegment?: AudioSegment;
  transcriptText: string;
  person?: string | null;
  speaker?: string | null;
  transcriptStorageObjectId?: string | number;
  createdAt: string;
}

export interface CreateTranscriptPayload {
  audioUploadId: string | number;
  audioSegmentId: string | number;
  transcriptText: string;
  person?: string | null;
  transcriptStorageObjectId?: string | number;
}

export type UpdateTranscriptPayload = Partial<CreateTranscriptPayload>;
