import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QUERY_KEYS } from "@/shared/constants";
import { useLanguageStore } from "@/shared/i18n";
import { backupService } from "../services";
import type { BackupStatusResponse } from "../types";

const msg = (vi: string, en: string) =>
  useLanguageStore.getState().language === "en" ? en : vi;

export function useBackups(limit = 100) {
  return useQuery({
    queryKey: [...QUERY_KEYS.BACKUPS, { limit }],
    queryFn: () => backupService.getBackups(limit),
  });
}

export function useBackupStatus() {
  const queryClient = useQueryClient();
  const prevRunningRef = useRef<boolean>(false);

  const query = useQuery({
    queryKey: QUERY_KEYS.BACKUPS_STATUS,
    queryFn: () => backupService.getStatus(),
    refetchInterval: (q) => (q.state.data?.running ? 3000 : false),
  });

  useEffect(() => {
    const isRunning = Boolean(query.data?.running);
    if (prevRunningRef.current && !isRunning) {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BACKUPS });
      if (query.data?.lastRun?.success) {
        toast.success(
          msg(
            "Sao lưu cơ sở dữ liệu hoàn tất!",
            "Database backup completed successfully!"
          )
        );
      } else if (query.data?.lastRun?.error) {
        toast.error(query.data.lastRun.error);
      }
    }
    prevRunningRef.current = isRunning;
  }, [query.data?.running, query.data?.lastRun, queryClient]);

  return query;
}

export function useRunBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => backupService.runBackup(),
    onSuccess: (data) => {
      queryClient.setQueryData<BackupStatusResponse>(
        QUERY_KEYS.BACKUPS_STATUS,
        data
      );
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.BACKUPS_STATUS,
      });
      toast.info(
        msg(
          "Đang tiến hành sao lưu cơ sở dữ liệu...",
          "Database backup started in background..."
        )
      );
    },
    onError: (err: unknown) => {
      const error = err as {
        response?: { status?: number; data?: { message?: string } };
      };
      if (error?.response?.status === 409) {
        toast.warning(
          msg(
            "Đang có tiến trình sao lưu khác đang chạy.",
            "Another backup process is already running."
          )
        );
        void queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.BACKUPS_STATUS,
        });
        return;
      }
      toast.error(
        error?.response?.data?.message ||
          msg(
            "Không thể khởi chạy sao lưu cơ sở dữ liệu.",
            "Unable to start database backup."
          )
      );
    },
  });
}

export function useDownloadBackup() {
  return useMutation({
    mutationFn: ({ key, fileName }: { key: string; fileName?: string }) =>
      backupService.downloadBackup(key, fileName),
    onSuccess: () => {
      toast.success(
        msg("Đã tải xuống tệp sao lưu!", "Backup file downloaded!")
      );
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(
        error?.response?.data?.message ||
          msg(
            "Không thể tải xuống tệp sao lưu.",
            "Unable to download backup file."
          )
      );
    },
  });
}
