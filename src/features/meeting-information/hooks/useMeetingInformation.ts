import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { meetingInformationService } from "../services";
import type {
  MeetingInformation,
  GetMyMeetingsParams,
  CreateMeetingInformationDto,
  UpdateMeetingInformationDto,
  AddMeetingInformationUserDto,
} from "../types";

export function useMeetingInformation() {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_INFORMATION,
    queryFn: () => meetingInformationService.getAll(),
  });
}

export function useMyMeetings(
  params?: GetMyMeetingsParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: params
      ? [...QUERY_KEYS.MEETING_INFORMATION_MY, params]
      : QUERY_KEYS.MEETING_INFORMATION_MY,
    queryFn: () => meetingInformationService.getMyMeetings(params),
    enabled: options?.enabled ?? true,
  });
}

export function useMeetingInformationDetail(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_INFORMATION_DETAIL(id),
    queryFn: () => meetingInformationService.getById(id),
    enabled: !!id,
  });
}

export function useMeetingInformationUsers(id?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_INFORMATION_USERS(id || ""),
    queryFn: () => meetingInformationService.getMeetingUsers(id || ""),
    enabled: !!id,
  });
}

export function useMeetingInformationEmails(meetingInformationId?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MEETING_INFORMATION_EMAILS(meetingInformationId || ""),
    queryFn: () => meetingInformationService.getMeetingEmails(meetingInformationId || ""),
    enabled: !!meetingInformationId,
  });
}

export function useWorkspaceMeetingInformation(
  workspaceId?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: workspaceId
      ? QUERY_KEYS.WORKSPACE_MEETING_INFORMATION(workspaceId)
      : QUERY_KEYS.MEETING_INFORMATION,
    queryFn: async () => {
      const records = await meetingInformationService.getAll(workspaceId);
      const workspaceRecords = workspaceId
        ? records.filter((r) => r.workspaceId === workspaceId)
        : records;

      // Enhance meeting information with their live members from GET /meeting-information/{id}/users
      const detailedRecords = await Promise.all(
        workspaceRecords.map(async (rec) => {
          try {
            const detailWithUsers = await meetingInformationService.getMeetingUsers(rec.id);
            const extra = detailWithUsers as unknown as Partial<MeetingInformation>;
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

export function useCreateMeetingInformation(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateMeetingInformationDto) =>
      meetingInformationService.create(data),
    onSuccess: (result) => {
      toast.success("Tạo thông tin cuộc họp thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
      if (result.workspaceId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.WORKSPACE_MEETING_INFORMATION(result.workspaceId),
        });
      }
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Tạo thông tin cuộc họp thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useUpdateMeetingInformation(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMeetingInformationDto }) =>
      meetingInformationService.update(id, data),
    onSuccess: (_, variables) => {
      toast.success("Cập nhật cuộc họp thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_INFORMATION_DETAIL(variables.id),
      });
      if (variables.data.workspaceId) {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.WORKSPACE_MEETING_INFORMATION(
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

export function useDeleteMeetingInformation(options?: {
  onSuccess?: () => void;
  successMessage?: string;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => meetingInformationService.softDelete(id),
    onSuccess: (_, id) => {
      toast.success(options?.successMessage || "Đã xóa thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_INFORMATION_DETAIL(id),
      });
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Thao tác thất bại, vui lòng thử lại.";
      toast.error(message);
    },
  });
}

export function useAddMeetingInformationUser(options?: { onSuccess?: () => void }) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      meetingInformationId,
      data,
    }: {
      meetingInformationId: string;
      data: AddMeetingInformationUserDto;
    }) => meetingInformationService.addUser(meetingInformationId, data),
    onSuccess: (_, variables) => {
      toast.success("Thêm người dùng vào cuộc họp thành công!");
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_INFORMATION_USERS(variables.meetingInformationId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_INFORMATION_DETAIL(variables.meetingInformationId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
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

export function useRemoveMeetingInformationUser(options?: {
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
    }) => meetingInformationService.removeUser(meetingInformationId, userId),
    onSuccess: (_, variables) => {
      toast.success("Đã xóa người dùng khỏi cuộc họp!");
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_INFORMATION_USERS(variables.meetingInformationId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MEETING_INFORMATION_DETAIL(variables.meetingInformationId),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.MEETING_INFORMATION });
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
