import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileAudio,
  Info,
  Mic,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Video,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { isManager } from "@/shared/utils/role";
import { useMyWorkspaces } from "@/features/workspaces/hooks";
import type { Workspace } from "@/features/workspaces/types";
import { useMyVoiceProfiles, useUpdateVoiceSample } from "../hooks/useVoiceSamples";
import type { VoiceSample } from "../types";
import { isDeletedVoiceSampleStatus } from "../utils/status";

const RETENTION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = RETENTION_DAYS * DAY_MS;
const PAGE_SIZE = 10;

function getSampleFileName(sample: VoiceSample): string {
  return sample.storageObject?.originalFileName || `voice-sample-${sample.id}.wav`;
}

function getSampleAudioUrl(sample: VoiceSample): string | undefined {
  return sample.downloadUrl || sample.url;
}

function formatFileSize(bytes?: number | string): string {
  if (!bytes || Number.isNaN(Number(bytes))) return "";
  const kb = Number(bytes) / 1024;
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(2)} MB`;
  }
  return `${kb.toFixed(1)} KB`;
}

export function VoiceSampleTrashPage() {
  const { tr, language } = useTranslation();
  const { user, userId: storeUserId } = useAuthStore();
  const currentUserId = String(user?.id || storeUserId || "").trim();

  const { data: samples = [], isLoading, isFetching, refetch } = useMyVoiceProfiles();
  const updateSampleMutation = useUpdateVoiceSample();

  const { data: rawMyWorkspaces } = useMyWorkspaces({ page: 1, limit: 1000 });
  const isAnyWorkspaceManager = useMemo(() => {
    if (!currentUserId) return false;
    const myWorkspaces: Workspace[] = Array.isArray(rawMyWorkspaces)
      ? rawMyWorkspaces
      : Array.isArray((rawMyWorkspaces as unknown as { data?: unknown })?.data)
      ? ((rawMyWorkspaces as unknown as { data: Workspace[] }).data ?? [])
      : [];
    return myWorkspaces.some((ws) =>
      (ws.workspaceUsers || []).some(
        (u) =>
          String(u.userId || u.user?.id || "") === currentUserId &&
          isManager(u.workspaceRole)
      )
    );
  }, [rawMyWorkspaces, currentUserId]);

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [restoringId, setRestoringId] = useState<string | number | null>(null);
  const [nowTimestamp, setNowTimestamp] = useState(() => Date.now());

  const deletedRecentSamples = useMemo(() => {
    return samples
      .filter((sample) => {
        if (!isDeletedVoiceSampleStatus(sample.sampleStatus)) return false;
        if (!sample.createdAt) return false;
        const createdMs = new Date(sample.createdAt).getTime();
        if (Number.isNaN(createdMs)) return false;
        return nowTimestamp - createdMs <= THIRTY_DAYS_MS;
      })
      .sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
  }, [samples, nowTimestamp]);

  const filteredSamples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return deletedRecentSamples;
    return deletedRecentSamples.filter((sample) => {
      const fileName = getSampleFileName(sample).toLowerCase();
      return fileName.includes(q) || String(sample.id).toLowerCase().includes(q);
    });
  }, [deletedRecentSamples, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredSamples.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedSamples = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSamples.slice(start, start + PAGE_SIZE);
  }, [filteredSamples, safePage]);

  const handleRefresh = () => {
    setNowTimestamp(Date.now());
    refetch();
  };

  const handleRestore = (sample: VoiceSample) => {
    setRestoringId(sample.id);
    updateSampleMutation.mutate(
      {
        id: sample.id,
        data: { sampleStatus: "Completed" },
      },
      {
        onSettled: () => setRestoringId(null),
      }
    );
  };

  const getRemainingDays = (createdAt?: string): number => {
    if (!createdAt) return 0;
    const createdMs = new Date(createdAt).getTime();
    if (Number.isNaN(createdMs)) return 0;
    const elapsedMs = Math.max(0, nowTimestamp - createdMs);
    return Math.max(1, Math.ceil((THIRTY_DAYS_MS - elapsedMs) / DAY_MS));
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString(language === "vi" ? "vi-VN" : "en-US", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {tr("Thùng rác mẫu giọng nói", "Voice Sample Trash")}
            </h1>
            <span className="inline-flex items-center rounded-full bg-rose-500/10 border border-rose-500/20 px-2.5 py-0.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
              {deletedRecentSamples.length} {tr("mẫu", "samples")}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Danh sách các mẫu giọng nói đã xóa trong 30 ngày gần đây của bạn.",
              "List of your voice samples deleted within the last 30 days."
            )}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isFetching}
          className="gap-2 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
          {tr("Làm mới", "Refresh")}
        </Button>
      </div>

      {/* Navigation tabs when user is a Workspace Manager */}
      {isAnyWorkspaceManager && (
        <div className="flex items-center gap-2 border-b border-border">
          <Link
            to="/voice-samples/trash"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 border-primary text-primary transition-colors"
          >
            <Mic className="size-4" />
            <span>{tr("Mẫu giọng nói", "Voice Samples")}</span>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
              {deletedRecentSamples.length}
            </span>
          </Link>

          <Link
            to="/meeting-information/trash"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 border-transparent text-muted-foreground hover:text-foreground transition-colors"
          >
            <Video className="size-4" />
            <span>{tr("Cuộc họp đã xóa", "Deleted Meetings")}</span>
          </Link>
        </div>
      )}

      {/* Retention notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
        <Info className="size-4 mt-0.5 shrink-0" />
        <p>
          {tr(
            "Chỉ hiển thị các mẫu giọng nói có trạng thái đã xóa và được tạo trong vòng 30 ngày trở lại đây. Bạn có thể nghe lại hoặc khôi phục mẫu giọng nói về danh sách hoạt động.",
            "Only deleted voice samples created within the last 30 days are shown here. You can preview or restore them to your active list."
          )}
        </p>
      </div>

      {/* Search bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={tr("Tìm kiếm theo tên file...", "Search by file name...")}
            className="w-full h-10 rounded-xl border border-border bg-card pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center text-sm text-muted-foreground">
          {tr("Đang tải danh sách mẫu giọng nói đã xóa...", "Loading deleted voice samples...")}
        </div>
      ) : filteredSamples.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Trash2 className="size-5" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            {tr("Thùng rác trống", "Trash is empty")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {searchQuery.trim()
              ? tr(
                  "Không tìm thấy mẫu giọng nói nào khớp với từ khóa tìm kiếm.",
                  "No deleted voice samples match your search query."
                )
              : tr(
                  "Không có mẫu giọng nói đã xóa nào trong vòng 30 ngày qua.",
                  "No deleted voice samples in the last 30 days."
                )}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3.5">{tr("Tên file", "File Name")}</th>
                  <th className="px-4 py-3.5">{tr("Thời lượng", "Duration")}</th>
                  <th className="px-4 py-3.5">{tr("Ngày tạo", "Created At")}</th>
                  <th className="px-4 py-3.5">{tr("Thời hạn còn lại", "Remaining")}</th>
                  <th className="px-4 py-3.5">{tr("Nghe thử", "Preview")}</th>
                  <th className="px-4 py-3.5 text-right">{tr("Hành động", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {paginatedSamples.map((sample) => {
                  const fileName = getSampleFileName(sample);
                  const audioUrl = getSampleAudioUrl(sample);
                  const fileSize = formatFileSize(sample.storageObject?.fileSize);
                  const remainingDays = getRemainingDays(sample.createdAt);
                  const isRestoring = restoringId === sample.id && updateSampleMutation.isPending;

                  return (
                    <tr key={sample.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <FileAudio className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <div
                              className="font-medium text-foreground truncate max-w-[240px]"
                              title={fileName}
                            >
                              {fileName}
                            </div>
                            {fileSize && (
                              <div className="text-xs text-muted-foreground">{fileSize}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">
                        <div className="inline-flex items-center gap-1.5">
                          <Clock className="size-3.5" />
                          <span>{sample.durationSeconds ?? 0}s</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">
                        <div className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5" />
                          <span>{formatDate(sample.createdAt)}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            remainingDays <= 5
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                              : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                          }`}
                        >
                          {tr(`Còn ${remainingDays} ngày`, `${remainingDays}d left`)}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        {audioUrl ? (
                          <audio
                            controls
                            preload="none"
                            src={audioUrl}
                            className="h-8 w-56 max-w-full"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {tr("Không có audio", "No audio")}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isRestoring}
                          onClick={() => handleRestore(sample)}
                          className="gap-1.5 rounded-lg border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300 cursor-pointer"
                        >
                          <RotateCcw className={`size-3.5 ${isRestoring ? "animate-spin" : ""}`} />
                          {isRestoring
                            ? tr("Đang khôi phục...", "Restoring...")
                            : tr("Khôi phục", "Restore")}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredSamples.length > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <span>
                {tr("Hiển thị", "Showing")}{" "}
                <strong className="text-foreground">
                  {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredSamples.length)}
                </strong>{" "}
                {tr("trên tổng số", "of")}{" "}
                <strong className="text-foreground">{filteredSamples.length}</strong>{" "}
                {tr("kết quả", "results")}
              </span>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8 cursor-pointer"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="px-2 font-medium text-foreground">
                  {safePage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8 cursor-pointer"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
