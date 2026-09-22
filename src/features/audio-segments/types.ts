import type { AudioUpload } from "@/features/audio-uploads/types";

export interface AudioSegment {
  id: number;
  audioUploadId: number;
  audioUpload?: AudioUpload;
  segmentStorageObjectId?: number;
  segmentStorageObject?: {
    id: number;
    bucketName: string;
    objectKey: string;
    originalFileName: string;
    fileType: string | null;
    mimeType: string | null;
    fileSize: string | null;
    uploadedBy: string | null;
    createdAt: string;
    url: string;
  };
  startTime: string;
  endTime: string;
  confidenceScore: string;
  createdAt: string;
  person: string | null;
  url?: string;
}
