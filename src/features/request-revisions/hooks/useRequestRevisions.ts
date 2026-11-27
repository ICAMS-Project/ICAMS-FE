import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { meetingMinuteService } from "@/features/meeting-minutes/services";
import { requestRevisionService } from "../services";
import type {
  RequestRevision,
  GetRequestRevisionsQueryParams,
  CreateRequestRevisionDto,
  UpdateRequestRevisionDto,
} from "../types";

export function useRequestRevisions(params?: GetRequestRevisionsQueryParams) {
  return useQuery({
    queryKey: QUERY_KEYS.REQUEST_REVISIONS_LIST(params),
    queryFn: () => requestRevisionService.getAll(params),
  });
}

export function useRequestRevisionDetail(id?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.REQUEST_REVISION_DETAIL(id || ""),
    queryFn: () => requestRevisionService.getById(id || ""),
    enabled: !!id,
  });
}

export function useCreateRequestRevision(options?: {
  onSuccess?: (created: RequestRevision) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateRequestRevisionDto) =>
      requestRevisionService.create(data),
    onSuccess: (created) => {
      toast.success("Đã gửi yêu cầu chỉnh sửa biên bản thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.REQUEST_REVISIONS });
      options?.onSuccess?.(created);
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Gửi yêu cầu chỉnh sửa thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useUpdateRequestRevision(options?: {
  onSuccess?: (updated: RequestRevision) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateRequestRevisionDto;
    }) => requestRevisionService.update(id, data),
    onSuccess: async (updated, variables) => {
      if (variables.data.status === "yes") {
        toast.success("Đã hoàn thành & phê duyệt biên bản cuộc họp!", {
          description:
            "Hệ thống đang tự động tạo tệp PDF và gửi về email. Vui lòng kiểm tra hộp thư của bạn!",
          duration: 6000,
        });

        // Tự động chuyển trạng thái biên bản cuộc họp sang "approved"
        const targetMeetingId =
          updated?.meetingInformationId || variables.data.meetingInformationId;
        if (targetMeetingId) {
          try {
            const allMinutes = await meetingMinuteService.getAll();
            const matchingMinutes = (allMinutes || []).filter(
              (m) =>
                String(m.meetingId || m.meeting?.id || "").trim() ===
                String(targetMeetingId).trim()
            );
            await Promise.all(
              matchingMinutes
                .filter((m) => m.status !== "approved")
                .map((m) =>
                  meetingMinuteService.update(m.id, {
                    title: m.title || "Biên bản cuộc họp",
                    summary: m.summary || "",
                    conclusions: m.conclusions || "",
                    keyDecisions: Array.isArray(m.keyDecisions)
                      ? m.keyDecisions
                          .map((d) => (typeof d === "string" ? d : d?.content || "").trim())
                          .filter(Boolean)
                          .map((content) => ({ content, transcriptIds: [] }))
                      : m.keyDecisions
                      ? [{ content: m.keyDecisions, transcriptIds: [] }]
                      : [],
                    status: "approved",
                    participants:
                      typeof m.participants === "string" ? m.participants : "",
                    audioUploadId: m.audioUploadId
                      ? String(m.audioUploadId)
                      : undefined,
                    meetingId: String(targetMeetingId),
                    version: m.version || 1,
                  })
                )
            );
            queryClient.invalidateQueries({
              queryKey: QUERY_KEYS.MEETING_MINUTES,
            });
            queryClient.invalidateQueries({
              queryKey: QUERY_KEYS.MEETING_MINUTES_MY,
            });
          } catch (err) {
            console.warn("Auto-approve meeting minute warning:", err);
          }
        }
      } else if (variables.data.status === "no") {
        toast.info("Đã từ chối yêu cầu chỉnh sửa biên bản.");
      } else {
        toast.success("Cập nhật yêu cầu chỉnh sửa thành công!");
      }

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.REQUEST_REVISIONS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.REQUEST_REVISION_DETAIL(variables.id),
      });
      options?.onSuccess?.(updated);
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Cập nhật yêu cầu thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useDeleteRequestRevision(options?: {
  onSuccess?: () => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => requestRevisionService.delete(id),
    onSuccess: (_, id) => {
      toast.success("Đã xóa yêu cầu chỉnh sửa thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.REQUEST_REVISIONS });
      queryClient.removeQueries({
        queryKey: QUERY_KEYS.REQUEST_REVISION_DETAIL(id),
      });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Xóa yêu cầu chỉnh sửa thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}
