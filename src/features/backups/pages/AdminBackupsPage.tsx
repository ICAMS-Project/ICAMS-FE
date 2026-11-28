import { useMemo, useState } from "react";
import {
  DatabaseBackup,
  Download,
  Play,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  HardDrive,
  CalendarClock,
  Loader2,
  Search,
  X,
  FileArchive,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { useTranslation } from "@/shared/i18n";
import {
  useBackups,
  useBackupStatus,
  useDownloadBackup,
  useRunBackup,
} from "../hooks";

type TriggerFilter = "all" | "manual" | "schedule";

export default function AdminBackupsPage() {
  const { tr, isEnglish } = useTranslation();
  const {
    data: listData,
    isLoading: isLoadingList,
    isFetching: isFetchingList,
    refetch: refetchList,
  } = useBackups(100);
  const {
    data: statusData,
    isLoading: isLoadingStatus,
    isFetching: isFetchingStatus,
    refetch: refetchStatus,
  } = useBackupStatus();
  const runMutation = useRunBackup();
  const downloadMutation = useDownloadBackup();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<TriggerFilter>("all");
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const items = useMemo(() => listData?.items ?? [], [listData]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterType === "manual" && !item.manual) return false;
      if (filterType === "schedule" && item.manual) return false;
      if (!q) return true;
      return (
        item.fileName.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, filterType]);

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return tr("Chưa có", "N/A");
    try {
      return new Date(iso).toLocaleString(isEnglish ? "en-GB" : "vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const formatBytesToMB = (bytes?: number | null) => {
    if (!bytes || bytes <= 0) return "0 MB";
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleRefreshAll = () => {
    void refetchList();
    void refetchStatus();
  };

  const handleDownload = async (key: string, fileName: string) => {
    setDownloadingKey(key);
    try {
      await downloadMutation.mutateAsync({ key, fileName });
    } finally {
      setDownloadingKey(null);
    }
  };

  const isRunning = Boolean(statusData?.running);
  const isRefreshing = isFetchingList || isFetchingStatus;

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 animate-in fade-in duration-300">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-sm">
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <DatabaseBackup className="size-3.5" />
              <span>{tr("Sao lưu & Khôi phục S3", "S3 Backup & Recovery")}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {tr("Sao lưu Cơ sở dữ liệu", "Database Backups")}
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              {tr(
                "Theo dõi lịch sao lưu tự động, khởi chạy backup thủ công và tải về các tệp .dump từ S3 để khôi phục qua pg_restore.",
                "Monitor automated backup schedules, trigger manual backups, and download .dump archives from S3 for pg_restore."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              className="h-9 text-xs gap-1.5 rounded-xl cursor-pointer"
            >
              <RefreshCw
                className={`size-3.5 ${
                  isRefreshing ? "animate-spin text-primary" : ""
                }`}
              />
              <span>{tr("Làm mới", "Refresh")}</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => void runMutation.mutateAsync()}
              disabled={isRunning || runMutation.isPending}
              className="h-9 text-xs gap-1.5 rounded-xl shadow-sm cursor-pointer"
            >
              {isRunning || runMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Play className="size-3.5" />
              )}
              <span>
                {isRunning
                  ? tr("Đang sao lưu...", "Backing up...")
                  : tr("Backup ngay", "Backup Now")}
              </span>
            </Button>
          </div>
        </div>

        {/* Live Running Indicator */}
        {isRunning && (
          <div className="relative mt-5 flex items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <Loader2 className="size-4 animate-spin text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <p className="font-semibold text-amber-900 dark:text-amber-200">
                  {tr(
                    "Tiến trình sao lưu cơ sở dữ liệu đang chạy nền...",
                    "Database backup is currently running in the background..."
                  )}
                </p>
                {statusData?.current && (
                  <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                    {tr("Kích hoạt:", "Trigger:")}{" "}
                    <span className="font-mono font-semibold">
                      {statusData.current.trigger}
                    </span>{" "}
                    • {formatDateTime(statusData.current.startedAt)}
                  </p>
                )}
              </div>
            </div>
            <Badge className="bg-amber-500/20 text-amber-800 dark:text-amber-200 border-amber-500/30 text-[10px]">
              {tr("Đang đồng bộ", "Polling")}
            </Badge>
          </div>
        )}

        {/* 4 Status Cards */}
        <div className="relative mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* Schedule */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{tr("Lịch tự động", "Auto Schedule")}</span>
              <Clock className="size-3.5 text-primary" />
            </div>
            {isLoadingStatus ? (
              <p className="text-sm font-semibold text-muted-foreground">...</p>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold font-mono text-foreground">
                    {statusData?.time || "--:--"}
                  </span>
                  <Badge
                    className={
                      statusData?.enabled
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]"
                        : "bg-muted text-muted-foreground text-[10px]"
                    }
                  >
                    {statusData?.enabled
                      ? tr("Đang bật", "Enabled")
                      : tr("Đang tắt", "Disabled")}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  {statusData?.timezone || "UTC+7"}
                </p>
              </>
            )}
          </div>

          {/* Next Run */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{tr("Lần chạy kế tiếp", "Next Scheduled Run")}</span>
              <CalendarClock className="size-3.5 text-blue-500" />
            </div>
            <p className="text-sm font-bold text-foreground">
              {isLoadingStatus
                ? "..."
                : formatDateTime(statusData?.nextRunAt)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {tr("Tự động chạy hằng ngày", "Runs daily automatically")}
            </p>
          </div>

          {/* Last Run */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{tr("Lần chạy gần nhất", "Last Backup Run")}</span>
              {statusData?.lastRun?.success ? (
                <CheckCircle2 className="size-3.5 text-emerald-500" />
              ) : (
                <XCircle className="size-3.5 text-muted-foreground" />
              )}
            </div>
            {isLoadingStatus ? (
              <p className="text-sm font-semibold text-muted-foreground">...</p>
            ) : statusData?.lastRun ? (
              <>
                <div className="flex items-center gap-2">
                  <Badge
                    className={
                      statusData.lastRun.success
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]"
                        : "bg-destructive/10 text-destructive border-destructive/20 text-[10px]"
                    }
                  >
                    {statusData.lastRun.success
                      ? tr("Thành công", "Success")
                      : tr("Thất bại", "Failed")}
                  </Badge>
                  <span className="text-xs font-mono font-semibold text-foreground">
                    {formatBytesToMB(statusData.lastRun.sizeBytes)}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  {formatDateTime(statusData.lastRun.finishedAt)}
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                {tr("Chưa có dữ liệu", "No runs yet")}
              </p>
            )}
          </div>

          {/* Storage & pg_dump */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{tr("Kho lưu trữ S3", "S3 Storage")}</span>
              <HardDrive className="size-3.5 text-amber-500" />
            </div>
            <p className="text-sm font-bold font-mono text-foreground truncate">
              {statusData?.bucket || listData?.bucket || "back-up-db"}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              pg_dump v{statusData?.pgDump?.version ?? "-"} •{" "}
              {tr("Giữ audit log:", "Audit retention:")}{" "}
              {statusData?.auditLogRetentionDays ?? 90}{" "}
              {tr("ngày", "days")}
            </p>
          </div>
        </div>
      </div>

      {/* Backup Files Section */}
      <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileArchive className="size-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">
              {tr("Danh sách bản sao lưu", "Backup Archives")}
            </h2>
            <Badge variant="secondary" className="font-mono text-[11px]">
              {listData?.total ?? items.length}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-input bg-background p-0.5 text-xs">
              {(
                [
                  { key: "all", label: tr("Tất cả", "All") },
                  { key: "schedule", label: tr("Tự động", "Scheduled") },
                  { key: "manual", label: tr("Thủ công", "Manual") },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterType(tab.key)}
                  className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    filterType === tab.key
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr("Tìm tên tệp .dump...", "Search .dump file...")}
                className="h-9 w-full rounded-xl border border-input bg-background pl-8 pr-8 text-xs text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-border/70">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-muted/40 border-b border-border/70 text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="py-3 px-4 font-semibold">
                  {tr("Tệp sao lưu", "Backup File")}
                </th>
                <th className="py-3 px-4 font-semibold">
                  {tr("Loại", "Type")}
                </th>
                <th className="py-3 px-4 font-semibold">
                  {tr("Dung lượng", "Size")}
                </th>
                <th className="py-3 px-4 font-semibold">
                  {tr("Thời gian tạo", "Created At")}
                </th>
                <th className="py-3 px-4 font-semibold text-right">
                  {tr("Thao tác", "Action")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {isLoadingList ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-muted-foreground"
                  >
                    <Loader2 className="size-5 animate-spin mx-auto mb-2 text-primary" />
                    {tr("Đang tải danh sách bản sao lưu...", "Loading backups...")}
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-muted-foreground"
                  >
                    {tr(
                      "Không có bản sao lưu nào phù hợp.",
                      "No matching backup files found."
                    )}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isDownloadingThis = downloadingKey === item.key;
                  return (
                    <tr
                      key={item.key}
                      className="hover:bg-muted/25 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <p className="font-mono font-semibold text-foreground">
                          {item.fileName}
                        </p>
                        <p className="text-[11px] font-mono text-muted-foreground truncate max-w-md">
                          {item.key}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={
                            item.manual
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px]"
                              : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 text-[10px]"
                          }
                        >
                          {item.manual
                            ? tr("Thủ công", "Manual")
                            : tr("Tự động", "Scheduled")}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-foreground whitespace-nowrap">
                        {item.sizeMB.toFixed(2)} MB
                      </td>
                      <td className="py-3 px-4 font-mono text-muted-foreground whitespace-nowrap">
                        {isEnglish
                          ? formatDateTime(item.lastModified)
                          : item.lastModifiedVN ||
                            formatDateTime(item.lastModified)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isDownloadingThis}
                          onClick={() =>
                            void handleDownload(item.key, item.fileName)
                          }
                          className="h-8 text-xs gap-1.5 rounded-lg cursor-pointer"
                        >
                          {isDownloadingThis ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Download className="size-3.5" />
                          )}
                          <span>{tr("Tải xuống", "Download")}</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
