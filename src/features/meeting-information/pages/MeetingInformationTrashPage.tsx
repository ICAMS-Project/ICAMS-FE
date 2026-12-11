import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Folder,
  Info,
  Mic,
  RefreshCw,
  RotateCcw,
  Search,
  Video,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { isManager } from "@/shared/utils/role";
import { useMyWorkspaces } from "@/features/workspaces/hooks";
import type { Workspace } from "@/features/workspaces/types";
import { useDeleteMeetingInformation, useMyMeetings } from "../hooks";
import type { MeetingInformation } from "../types";

const PAGE_SIZE = 10;

export function MeetingInformationTrashPage() {
  const { tr, language } = useTranslation();
  const { user, userId: storeUserId } = useAuthStore();
  const currentUserId = String(user?.id || storeUserId || "").trim();

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [restoringMeetingId, setRestoringMeetingId] = useState<string | null>(null);

  const { data: rawMyWorkspaces } = useMyWorkspaces({ page: 1, limit: 1000 });
  const myWorkspaces = useMemo<Workspace[]>(() => {
    if (Array.isArray(rawMyWorkspaces)) return rawMyWorkspaces;
    const wrapped = rawMyWorkspaces as unknown as { data?: unknown } | undefined;
    return Array.isArray(wrapped?.data) ? (wrapped.data as Workspace[]) : [];
  }, [rawMyWorkspaces]);

  const { managedWorkspaceIds, workspaceNameMap } = useMemo(() => {
    const ids = new Set<string>();
    const nameMap = new Map<string, string>();
    for (const ws of myWorkspaces) {
      nameMap.set(String(ws.id), ws.name);
      if (!currentUserId) continue;
      const isWsMgr = (ws.workspaceUsers || []).some(
        (u) =>
          String(u.userId || u.user?.id || "") === currentUserId &&
          isManager(u.workspaceRole)
      );
      if (isWsMgr) {
        ids.add(String(ws.id));
      }
    }
    return { managedWorkspaceIds: ids, workspaceNameMap: nameMap };
  }, [myWorkspaces, currentUserId]);

  const isAnyWorkspaceManager = managedWorkspaceIds.size > 0;

  const {
    data: rawMyMeetings,
    isLoading,
    isFetching,
    refetch,
  } = useMyMeetings(
    { page: 1, limit: 100 },
    { enabled: isAnyWorkspaceManager }
  );

  const restoreMeetingMutation = useDeleteMeetingInformation({
    successMessage: tr("Khôi phục cuộc họp thành công!", "Meeting restored successfully!"),
  });

  const deletedManagedMeetings = useMemo<MeetingInformation[]>(() => {
    if (!isAnyWorkspaceManager) return [];
    const list = Array.isArray(rawMyMeetings)
      ? rawMyMeetings
      : Array.isArray((rawMyMeetings as unknown as { data?: unknown })?.data)
      ? ((rawMyMeetings as unknown as { data: MeetingInformation[] }).data ?? [])
      : [];

    return list
      .filter(
        (m) =>
          m.status?.toLowerCase() === "inactive" &&
          managedWorkspaceIds.has(String(m.workspaceId))
      )
      .sort((a, b) => {
        const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
        const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
        return timeB - timeA;
      });
  }, [rawMyMeetings, isAnyWorkspaceManager, managedWorkspaceIds]);

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return deletedManagedMeetings;
    return deletedManagedMeetings.filter((m) => {
      const wsName = (
        m.workspace?.name ||
        workspaceNameMap.get(String(m.workspaceId)) ||
        ""
      ).toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        (m.description && m.description.toLowerCase().includes(q)) ||
        wsName.includes(q)
      );
    });
  }, [deletedManagedMeetings, searchQuery, workspaceNameMap]);

  const totalPages = Math.max(1, Math.ceil(filteredMeetings.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedMeetings = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredMeetings.slice(start, start + PAGE_SIZE);
  }, [filteredMeetings, safePage]);

  const handleRestoreMeeting = (meeting: MeetingInformation) => {
    setRestoringMeetingId(meeting.id);
    restoreMeetingMutation.mutate(meeting.id, {
      onSettled: () => setRestoringMeetingId(null),
    });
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
              {tr("Thùng rác cuộc họp", "Meeting Trash")}
            </h1>
            <span className="inline-flex items-center rounded-full bg-rose-500/10 border border-rose-500/20 px-2.5 py-0.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
              {deletedManagedMeetings.length} {tr("cuộc họp", "meetings")}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Danh sách các cuộc họp đã xóa trong các Workspace bạn làm Quản lý.",
              "List of deleted meetings in Workspaces you manage."
            )}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-2 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
          {tr("Làm mới", "Refresh")}
        </Button>
      </div>

      {/* Navigation tabs between Trash pages */}
      <div className="flex items-center gap-2 border-b border-border">
        <Link
          to="/voice-samples/trash"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 border-transparent text-muted-foreground hover:text-foreground transition-colors"
        >
          <Mic className="size-4" />
          <span>{tr("Mẫu giọng nói", "Voice Samples")}</span>
        </Link>

        <Link
          to="/meeting-information/trash"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 border-primary text-primary transition-colors"
        >
          <Video className="size-4" />
          <span>{tr("Cuộc họp đã xóa", "Deleted Meetings")}</span>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
            {deletedManagedMeetings.length}
          </span>
        </Link>
      </div>

      {/* Info notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
        <Info className="size-4 mt-0.5 shrink-0" />
        <p>
          {tr(
            "Các cuộc họp có trạng thái đã xóa sẽ được ẩn khỏi thành viên (Người tham gia, Chủ trì, Thư ký) và chỉ hiển thị tại đây để Quản lý Workspace khôi phục khi cần.",
            "Deleted meetings are hidden from participants, hosts, and secretaries, and appear here for Workspace Managers to restore."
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
            placeholder={tr(
              "Tìm theo tên cuộc họp hoặc Workspace...",
              "Search by meeting title or Workspace..."
            )}
            className="w-full h-10 rounded-xl border border-border bg-card pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center text-sm text-muted-foreground">
          {tr("Đang tải danh sách cuộc họp đã xóa...", "Loading deleted meetings...")}
        </div>
      ) : filteredMeetings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Video className="size-5" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            {tr("Không có cuộc họp đã xóa", "No deleted meetings")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {searchQuery.trim()
              ? tr(
                  "Không tìm thấy cuộc họp nào khớp với từ khóa tìm kiếm.",
                  "No deleted meetings match your search query."
                )
              : tr(
                  "Chưa có cuộc họp nào ở trạng thái đã xóa trong các Workspace bạn quản lý.",
                  "No deleted meetings in Workspaces you manage."
                )}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3.5">{tr("Cuộc họp", "Meeting")}</th>
                  <th className="px-4 py-3.5">{tr("Không gian làm việc", "Workspace")}</th>
                  <th className="px-4 py-3.5">{tr("Thời gian bắt đầu", "Scheduled Start")}</th>
                  <th className="px-4 py-3.5">{tr("Trạng thái", "Status")}</th>
                  <th className="px-4 py-3.5 text-right">{tr("Hành động", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {paginatedMeetings.map((meeting) => {
                  const wsName =
                    meeting.workspace?.name ||
                    workspaceNameMap.get(String(meeting.workspaceId)) ||
                    "—";
                  const isRestoring =
                    restoringMeetingId === meeting.id && restoreMeetingMutation.isPending;

                  return (
                    <tr key={meeting.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                            <Video className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <div
                              className="font-medium text-foreground truncate max-w-[260px]"
                              title={meeting.title}
                            >
                              {meeting.title}
                            </div>
                            {meeting.description && (
                              <div className="text-xs text-muted-foreground truncate max-w-[260px]">
                                {meeting.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">
                        <div className="inline-flex items-center gap-1.5">
                          <Folder className="size-3.5 text-primary" />
                          <span>{wsName}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">
                        <div className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5" />
                          <span>{formatDate(meeting.scheduledStart || meeting.createdAt)}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                          {tr("Đã xóa", "Deleted")}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isRestoring}
                          onClick={() => handleRestoreMeeting(meeting)}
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

          {filteredMeetings.length > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <span>
                {tr("Hiển thị", "Showing")}{" "}
                <strong className="text-foreground">
                  {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredMeetings.length)}
                </strong>{" "}
                {tr("trên tổng số", "of")}{" "}
                <strong className="text-foreground">{filteredMeetings.length}</strong>{" "}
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
