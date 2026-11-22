import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type { GetMeetingPdfParams, MeetingMinutesPdfResponse } from "./types";

export const PDF_ENDPOINTS = API_ENDPOINTS.PDF;

const unwrapPdfResponse = (payload: unknown): MeetingMinutesPdfResponse => {
  const obj = payload as
    | (MeetingMinutesPdfResponse & { data?: MeetingMinutesPdfResponse })
    | undefined;
  if (obj?.data && typeof obj.data === "object" && !("url" in obj)) {
    return obj.data;
  }
  return (obj || {}) as MeetingMinutesPdfResponse;
};

export const resolvePdfUrl = (
  pdf?: MeetingMinutesPdfResponse | null
): string | null => {
  if (!pdf) return null;
  return pdf.pdfUrl || pdf.url || pdf.downloadUrl || null;
};

export const pdfService = {
  // GET /pdf/meeting-minutes/{meetingRecordId}?format=json&redirect=false
  async getMeetingMinutesPdf(
    params: GetMeetingPdfParams
  ): Promise<MeetingMinutesPdfResponse> {
    const response = await apiClient.get<MeetingMinutesPdfResponse>(
      PDF_ENDPOINTS.MEETING_MINUTES(params.meetingRecordId),
      {
        params: {
          format: params.format ?? "json",
          redirect: params.redirect ?? false,
        },
      }
    );
    return unwrapPdfResponse(response);
  },

  // GET /pdf/meeting-minutes/{meetingRecordId} (stream blob PDF trực tiếp)
  async getMeetingMinutesPdfBlob(meetingRecordId: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      PDF_ENDPOINTS.MEETING_MINUTES(meetingRecordId),
      {
        responseType: "blob",
      }
    );
    return response as unknown as Blob;
  },

  // GET /pdf/meeting-minutes/{meetingRecordId}/url
  async getMeetingMinutesPdfUrl(
    meetingRecordId: string
  ): Promise<MeetingMinutesPdfResponse> {
    const response = await apiClient.get<MeetingMinutesPdfResponse>(
      PDF_ENDPOINTS.MEETING_MINUTES_URL(meetingRecordId)
    );
    return unwrapPdfResponse(response);
  },

  // GET /pdf/url/{meetingRecordId} (endpoint rút gọn)
  async getQuickPdfUrl(
    meetingRecordId: string
  ): Promise<MeetingMinutesPdfResponse> {
    const response = await apiClient.get<MeetingMinutesPdfResponse>(
      PDF_ENDPOINTS.QUICK_URL(meetingRecordId)
    );
    return unwrapPdfResponse(response);
  },

  // POST /pdf/meeting-minutes/{meetingRecordId}/send-email
  async sendMeetingMinutesPdfEmail(
    meetingRecordId: string
  ): Promise<MeetingMinutesPdfResponse> {
    const response = await apiClient.post<MeetingMinutesPdfResponse>(
      PDF_ENDPOINTS.SEND_EMAIL(meetingRecordId)
    );
    return unwrapPdfResponse(response);
  },
};
