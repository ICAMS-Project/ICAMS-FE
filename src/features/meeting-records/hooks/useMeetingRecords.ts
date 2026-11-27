import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { meetingRecordService } from "../services";
import type {
  MeetingRecord,
  CreateMeetingRecordDto,
  UpdateMeetingRecordDto,
  AddMeetingRecordUserDto,
} from "../types";

export function useMeetingRecords() {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_RECORDS,
    queryFn: () => meetingRecordService.getAll(),
  });
}

export function useMeetingRecordDetail(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_RECORD_DETAIL(id),
    queryFn: () => meetingRecordService.getById(id),
    enabled: !!id,
  });
}

export function useMeetingRecordUsers(id?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_RECORD_USERS(id || ""),
    queryFn: () => meetingRecordService.getMeetingUsers(id || ""),
    enabled: !!id,
  });
}

export function useMeetingRecordEmails(meetingInformationId?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_RECORD_EMAILS(meetingInformationId || ""),
    queryFn: () => meetingRecordService.getMeetingEmails(meetingInformationId || ""),
    enabled: !!meetingInformationId,
  });
}

export function useWorkspaceMeetingRecords(
  workspaceId?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: workspaceId
      ? QUERY_KEYS.WORKSPACE_MEETING_RECORDS(workspaceId)
      : QUERY_KEYS.MEETING_RECORDS,
    queryFn: async () => {
      const records = await meetingRecordService.getAll(workspaceId);
      const workspaceRecords = workspaceId
        ? records.filter((r) => r.workspaceId === workspaceId)
        : records;

      // Enhance meeting records with their live members from GET /meeting-records/{id}/users
      const detailedRecords = await Promise.all(
        workspaceRecords.map(async (rec) => {
          try {
            const detailWithUsers = await meetingRecordService.getMeetingUsers(rec.id);
            const extra = detailWithUsers as unknown as Partial<MeetingRecord>;
            return {
              ...rec,
              downloadUrl: extra.downloadUrl || rec.downloadUrl,
              url: extra.url || rec.url,
              fileUrl: extra.fileUrl || rec.fileUrl,
              audioUrl: extra.audioUrl || rec.audioUrl,
              storageObject: extra.storageObject || rec.storageObject,
              audioUploads: extra.audioUploads || rec.audioUploads,
              meetingUsers: detailWithUsers.meetingUsers || [],
              creator: detailWithUsers.creator || rec.creator,
              workspace: detailWithUsers.workspace || rec.workspace,
            };
          } catch {
            return rec;
          }
        })
      );

      return detailedRecords;
    },
    enabled:
      options?.enabled !== undefined
        ? Boolean(workspaceId) && options.enabled
        : !!workspaceId,
  });
}

export function useCreateMeetingRecord(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateMeetingRecordDto) =>
      meetingRecordService.create(data),
    onSuccess: (result) => {
      toast.success("Tạo biên bản cuộc họp thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS });
      if (result.workspaceId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.WORKSPACE_MEETING_RECORDS(result.workspaceId),
        });
      }
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Tạo biên bản cuộc họp thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useUpdateMeetingRecord(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMeetingRecordDto }) =>
      meetingRecordService.update(id, data),
    onSuccess: (_, variables) => {
      toast.success("Cập nhật cuộc họp thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_RECORD_DETAIL(variables.id),
      });
      if (variables.data.workspaceId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.WORKSPACE_MEETING_RECORDS(
            variables.data.workspaceId
          ),
        });
      }
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Cập nhật cuộc họp thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useDeleteMeetingRecord(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => meetingRecordService.softDelete(id),
    onSuccess: (_, id) => {
      toast.success("Đã thay đổi trạng thái cuộc họp thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_RECORD_DETAIL(id),
      });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Thao tác thay đổi trạng thái thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useAddMeetingRecordUser(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      meetingInformationId,
      data,
    }: {
      meetingInformationId: string;
      data: AddMeetingRecordUserDto;
    }) => meetingRecordService.addUser(meetingInformationId, data),
    onSuccess: (_, variables) => {
      toast.success("Thêm người dùng vào cuộc họp thành công!");
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_RECORD_USERS(variables.meetingInformationId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_RECORD_DETAIL(variables.meetingInformationId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Thêm người dùng thất bại, vui lòng kiểm tra lại.";
      toast.error(message);
    },
  });
}

export function useRemoveMeetingRecordUser(options?: {
  onSuccess?: () => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      meetingInformationId,
      userId,
    }: {
      meetingInformationId: string;
      userId: string;
    }) => meetingRecordService.removeUser(meetingInformationId, userId),
    onSuccess: (_, variables) => {
      toast.success("Đã xóa người dùng khỏi cuộc họp!");
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_RECORD_USERS(variables.meetingInformationId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_RECORD_DETAIL(variables.meetingInformationId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_RECORDS });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Xóa người dùng khỏi cuộc họp thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}
