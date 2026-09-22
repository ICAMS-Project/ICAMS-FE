import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { speakerService } from "../services";
import type { CreateSpeakerDto, UpdateSpeakerDto, Speaker } from "../types";

export function useSpeakers() {
  return useQuery({
    queryKey: QUERY_KEYS.SPEAKERS,
    queryFn: () => speakerService.getAll(),
  });
}

export function useSpeakerDetail(id: string | number) {
  return useQuery({
    queryKey: QUERY_KEYS.SPEAKER_DETAIL(id),
    queryFn: () => speakerService.getById(id),
    enabled: !!id,
  });
}

export function useCreateSpeaker() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateSpeakerDto) => speakerService.create(data),
    onSuccess: () => {
      toast.success("Tạo mới diễn giả thành công!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPEAKERS });
    },
    onError: () => {
      toast.error("Tạo diễn giả thất bại, vui lòng thử lại.");
    },
  });
}

export function useUpdateSpeaker() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: UpdateSpeakerDto }) =>
      speakerService.update(id, data),
    onSuccess: (updatedSpeaker, variables) => {
      toast.success("Cập nhật diễn giả thành công!");
      
      queryClient.setQueryData(
        QUERY_KEYS.SPEAKERS,
        (oldData: Speaker[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.map((speaker) =>
            speaker.id === variables.id ? { ...speaker, ...updatedSpeaker } : speaker
          );
        }
      );

      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.SPEAKER_DETAIL(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPEAKERS });
    },
    onError: () => {
      toast.error("Cập nhật diễn giả thất bại, vui lòng thử lại.");
    },
  });
}

export function useDeleteSpeaker() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string | number) => speakerService.remove(id),
    onSuccess: (_data, id) => {
      toast.success("Xóa diễn giả thành công!");
      
      queryClient.setQueryData(
        QUERY_KEYS.SPEAKERS,
        (oldData: Speaker[] | undefined) => {
          if (!oldData) return oldData;
          return oldData.filter((speaker) => speaker.id !== id);
        }
      );

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPEAKERS });
    },
    onError: () => {
      toast.error("Xóa diễn giả thất bại, vui lòng thử lại.");
    },
  });
}
