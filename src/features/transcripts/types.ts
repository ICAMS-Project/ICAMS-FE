import type { AudioUpload } from "@/features/audio-uploads/types";
import type { AudioSegment } from "@/features/audio-segments/types";

export interface Transcript {
  id: number;
  audioUploadId: number;
  audioUpload?: AudioUpload;
  audioSegmentId: number;
  audioSegment?: AudioSegment;
  transcriptText: string;
  person: string | null;
  transcriptStorageObjectId?: number;
  createdAt: string;
}

export interface CreateTranscriptPayload {
  audioUploadId: number;
  audioSegmentId: number;
  transcriptText: string;
  person: string | null;
  transcriptStorageObjectId?: number;
}

export type UpdateTranscriptPayload = Partial<CreateTranscriptPayload>;
