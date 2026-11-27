import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { pdfService, resolvePdfUrl } from "../services";
import { usePdfStore } from "../store";
import type { GetMeetingPdfParams, MeetingMinutesPdfResponse } from "../types";

export const PDF_QUERY_KEYS = {
  ALL: QUERY_KEYS.PDF,
  MEETING_PDF: QUERY_KEYS.PDF_MEETING_MINUTES,
  MEETING_PDF_URL: QUERY_KEYS.PDF_MEETING_MINUTES_URL,
  QUICK_URL: QUERY_KEYS.PDF_QUICK_URL,
};

const extractErrorMessage = (error: unknown, fallback: string): string => {
  const err = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = err?.response?.data?.message || err?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || fallback;
};

export function useMeetingPdfUrl(
  meetingInformationId?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: PDF_QUERY_KEYS.MEETING_PDF_URL(meetingInformationId || ""),
    queryFn: () => pdfService.getMeetingMinutesPdfUrl(meetingInformationId || ""),
    enabled: Boolean(meetingInformationId) && (options?.enabled ?? true),
  });
}

export function useQuickPdfUrl(
  meetingInformationId?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: PDF_QUERY_KEYS.QUICK_URL(meetingInformationId || ""),
    queryFn: () => pdfService.getQuickPdfUrl(meetingInformationId || ""),
    enabled: Boolean(meetingInformationId) && (options?.enabled ?? true),
  });
}

export function useFetchMeetingPdf(options?: {
  onSuccess?: (pdf: MeetingMinutesPdfResponse) => void;
}) {
  const setActivePdf = usePdfStore((s) => s.setActivePdf);

  return useMutation({
    mutationFn: (params: GetMeetingPdfParams) =>
      pdfService.getMeetingMinutesPdf(params),
    onSuccess: (pdf) => {
      setActivePdf(pdf);
      options?.onSuccess?.(pdf);
    },
    onError: (error) => {
      toast.error(
        extractErrorMessage(error, "Không thể lấy file PDF biên bản cuộc họp.")
      );
    },
  });
}

export function useDownloadMeetingPdf(options?: {
  onSuccess?: (url: string) => void;
}) {
  return useMutation({
    mutationFn: async (meetingInformationId: string) => {
      const pdf = await pdfService.getMeetingMinutesPdf({
        meetingInformationId,
        format: "json",
        redirect: false,
      });
      const url = resolvePdfUrl(pdf);
      if (url) {
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        if (pdf.filename) {
          link.download = pdf.filename;
        }
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return url;
      }

      const blob = await pdfService.getMeetingMinutesPdfBlob(meetingInformationId);
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = pdf.filename || `meeting-minutes-${meetingInformationId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      return blobUrl;
    },
    onSuccess: (url) => {
      toast.success("Đã tải xuống biên bản PDF!");
      options?.onSuccess?.(url);
    },
    onError: (error) => {
      toast.error(
        extractErrorMessage(error, "Tải xuống biên bản PDF thất bại.")
      );
    },
  });
}

export function useSendMeetingPdfEmail(options?: {
  onSuccess?: (pdf: MeetingMinutesPdfResponse) => void;
}) {
  const queryClient = useQueryClient();
  const setActivePdf = usePdfStore((s) => s.setActivePdf);

  return useMutation({
    mutationFn: (meetingInformationId: string) =>
      pdfService.sendMeetingMinutesPdfEmail(meetingInformationId),
    onSuccess: (pdf, meetingInformationId) => {
      setActivePdf(pdf);
      queryClient.invalidateQueries({
        queryKey: PDF_QUERY_KEYS.MEETING_PDF_URL(meetingInformationId),
      });
      queryClient.invalidateQueries({
        queryKey: PDF_QUERY_KEYS.QUICK_URL(meetingInformationId),
      });
      toast.success(
        pdf?.message || "Đã tạo PDF và gửi email tới toàn bộ thành viên!"
      );
      options?.onSuccess?.(pdf);
    },
    onError: (error) => {
      toast.error(
        extractErrorMessage(
          error,
          "Gửi email biên bản PDF thất bại, vui lòng thử lại."
        )
      );
    },
  });
}
