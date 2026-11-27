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
  // GET /pdf/meeting-minutes/{meetingInformationId}?format=json&redirect=false
  async getMeetingMinutesPdf(
    params: GetMeetingPdfParams
  ): Promise<MeetingMinutesPdfResponse> {
    const response = await apiClient.get<MeetingMinutesPdfResponse>(
      PDF_ENDPOINTS.MEETING_MINUTES(params.meetingInformationId),
      {
        params: {
          format: params.format ?? "json",
          redirect: params.redirect ?? false,
        },
      }
    );
    return unwrapPdfResponse(response);
  },

  // GET /pdf/meeting-minutes/{meetingInformationId} (stream blob PDF trực tiếp)
  async getMeetingMinutesPdfBlob(meetingInformationId: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      PDF_ENDPOINTS.MEETING_MINUTES(meetingInformationId),
      {
        responseType: "blob",
      }
    );
    return response as unknown as Blob;
  },

  // GET /pdf/meeting-minutes/{meetingInformationId}/url
  async getMeetingMinutesPdfUrl(
    meetingInformationId: string
  ): Promise<MeetingMinutesPdfResponse> {
    const response = await apiClient.get<MeetingMinutesPdfResponse>(
      PDF_ENDPOINTS.MEETING_MINUTES_URL(meetingInformationId)
    );
    return unwrapPdfResponse(response);
  },

  // GET /pdf/url/{meetingInformationId} (endpoint rút gọn)
  async getQuickPdfUrl(
    meetingInformationId: string
  ): Promise<MeetingMinutesPdfResponse> {
    const response = await apiClient.get<MeetingMinutesPdfResponse>(
      PDF_ENDPOINTS.QUICK_URL(meetingInformationId)
    );
    return unwrapPdfResponse(response);
  },

  // POST /pdf/meeting-minutes/{meetingInformationId}/send-email
  async sendMeetingMinutesPdfEmail(
    meetingInformationId: string
  ): Promise<MeetingMinutesPdfResponse> {
    const response = await apiClient.post<MeetingMinutesPdfResponse>(
      PDF_ENDPOINTS.SEND_EMAIL(meetingInformationId)
    );
    return unwrapPdfResponse(response);
  },
};
