import type { AudioUpload } from "@/features/audio-uploads/types";

export interface AudioSegment {
  id: string | number;
  audioUploadId: string | number;
  audioUpload?: AudioUpload;
  segmentStorageObjectId?: string | number;
  segmentStorageObject?: {
    id: string | number;
    bucketName?: string;
    objectKey?: string;
    originalFileName?: string;
    fileType?: string | null;
    mimeType?: string | null;
    fileSize?: string | number | null;
    uploadedBy?: string | null;
    createdAt?: string;
    url?: string;
  };
  startTime?: number | string;
  endTime?: number | string;
  confidenceScore?: number | string;
  createdAt?: string;
  person?: string | null;
  url?: string;
}
