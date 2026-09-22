import type { AudioUpload } from "@/features/audio-uploads/types";

export interface ActionItem {
  id: number;
  meetingMinutesId: number;
  description: string;
  startTime: string;
  deadline: string;
  status: string;
  personResponsible: string;
  createdAt: string;
}

export interface MeetingMinute {
  id: number;
  audioUploadId: number;
  audioUpload: AudioUpload;
  title: string;
  participants: string;
  summary: string;
  keyDecisions: string;
  conclusions: string;
  status: string;
  generatedAt: string;
  actionItems: ActionItem[];
}

export interface UpdateMeetingMinuteDto {
  audioUploadId?: number;
  title?: string;
  participants?: string;
  summary?: string;
  keyDecisions?: string;
  conclusions?: string;
  status?: string;
}
