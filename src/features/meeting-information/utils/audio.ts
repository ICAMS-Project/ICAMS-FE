import type { MeetingInformation, MeetingAudioUpload } from "../types";

export function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0 || isNaN(seconds)) return "00:00";
  const totalSeconds = Math.floor(seconds);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0 || isNaN(bytes)) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const val = (bytes / Math.pow(1024, i)).toFixed(i > 1 ? 2 : 1);
  return `${val} ${units[i]}`;
}

export interface MeetingAudioInfo {
  hasAudio: boolean;
  audioUrl: string | null;
  fileName: string;
  fileSize: string;
  fileSizeBytes: number;
  durationSeconds: number;
  formattedDuration: string;
  processingStatus: string;
  uploadedBy: string;
  uploadedAt: string;
  latestUploadId: string;
  allUploads: MeetingAudioUpload[];
}

export function getMeetingAudioInfo(meeting?: MeetingInformation | null): MeetingAudioInfo {
  if (!meeting) {
    return {
      hasAudio: false,
      audioUrl: null,
      fileName: "",
      fileSize: "0 B",
      fileSizeBytes: 0,
      durationSeconds: 0,
      formattedDuration: "00:00",
      processingStatus: "none",
      uploadedBy: "",
      uploadedAt: "",
      latestUploadId: "",
      allUploads: [],
    };
  }

  const uploads = Array.isArray(meeting.audioUploads) ? [...meeting.audioUploads] : [];
  // Sort latest uploads first
  uploads.sort((a, b) => {
    const timeA = new Date(a.uploadedAt || (a as { createdAt?: string }).createdAt || 0).getTime();
    const timeB = new Date(b.uploadedAt || (b as { createdAt?: string }).createdAt || 0).getTime();
    return timeB - timeA;
  });
  const latestUpload = uploads.length > 0 ? uploads[0] : null;

  // Resolve best available audio URL
  const audioUrl =
    meeting.audioUrl ||
    meeting.downloadUrl ||
    meeting.url ||
    meeting.fileUrl ||
    latestUpload?.downloadUrl ||
    latestUpload?.url ||
    latestUpload?.fileUrl ||
    meeting.storageObject?.downloadUrl ||
    meeting.storageObject?.url ||
    meeting.storageObject?.fileUrl ||
    null;

  const hasAudio = !!audioUrl && audioUrl.trim().length > 0;

  const fileName =
    meeting.storageObject?.originalFileName ||
    latestUpload?.storageObject?.originalFileName ||
    (hasAudio ? "Bản ghi âm cuộc họp" : "");

  const fileSizeBytes =
    Number(meeting.storageObject?.fileSize) ||
    Number(latestUpload?.storageObject?.fileSize) ||
    0;

  const fileSize = formatBytes(fileSizeBytes);

  const durationSeconds =
    typeof latestUpload?.durationSeconds === "number" && latestUpload.durationSeconds > 0
      ? latestUpload.durationSeconds
      : 0;

  const formattedDuration = formatDuration(durationSeconds);

  const processingStatus =
    latestUpload?.processingStatus || (hasAudio ? "completed" : "none");

  // Determine uploader name
  let uploadedBy: string;
  if (latestUpload?.uploadedBy) {
    const u = latestUpload.uploadedBy;
    uploadedBy =
      (typeof u === "object" && (u.fullName || u.email)) || "Thư ký cuộc họp";
  } else if (meeting.creator && typeof meeting.creator === "object") {
    uploadedBy = meeting.creator.fullName || meeting.creator.email || "Thư ký cuộc họp";
  } else {
    uploadedBy = "Thư ký cuộc họp";
  }

  const uploadedAt =
    latestUpload?.uploadedAt || meeting.updatedAt || meeting.createdAt || "";

  const meetingObj = meeting as unknown as Record<string, unknown>;
  const latestUploadId =
    (latestUpload?.id ? String(latestUpload.id) : "") ||
    (meetingObj.audioUploadId ? String(meetingObj.audioUploadId) : "") ||
    (typeof meetingObj.audioUpload === "object" && meetingObj.audioUpload && "id" in meetingObj.audioUpload
      ? String((meetingObj.audioUpload as { id: unknown }).id)
      : "") ||
    (meetingObj.audio_upload_id ? String(meetingObj.audio_upload_id) : "");

  return {
    hasAudio,
    audioUrl,
    fileName,
    fileSize,
    fileSizeBytes,
    durationSeconds,
    formattedDuration,
    processingStatus,
    uploadedBy,
    uploadedAt,
    latestUploadId,
    allUploads: uploads,
  };
}
