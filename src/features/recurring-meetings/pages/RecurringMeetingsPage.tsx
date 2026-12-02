import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Folder,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { isManager } from "@/shared/utils/role";
import { useMyWorkspaces } from "@/features/workspaces/hooks";
import type { Workspace } from "@/features/workspaces/types";
import {
  useMyRecurringMeetings,
  useRecurringMeetings,
  useUpdateRecurringMeeting,
} from "../hooks";
import {
  RecurringMeetingDeleteModal,
  RecurringMeetingDetailModal,
  RecurringMeetingFormModal,
  RecurringMeetingTable,
} from "../components";
import type { RecurringMeeting } from "../types";

const PAGE_SIZE = 10;

export function RecurringMeetingsPage() {
  const { tr } = useTranslation();
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith("/admin");
  const { user, userId: storeUserId } = useAuthStore();
  const currentUserId = String(user?.id || storeUserId || "").trim();

  const [workspaceFilter, setWorkspaceFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED">("ALL");
  const [page, setPage] = useState(1);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<RecurringMeeting | null>(null);
  const [detailSchedule, setDetailSchedule] = useState<RecurringMeeting | null>(null);
  const [deletingSchedule, setDeletingSchedule] = useState<RecurringMeeting | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const { data: rawMyWorkspaces } = useMyWorkspaces({ page: 1, limit: 1000 });
  const workspaces = useMemo<Workspace[]>(() => {
    if (Array.isArray(rawMyWorkspaces)) return rawMyWorkspaces;
    const wrapped = rawMyWorkspaces as unknown as { data?: unknown } | undefined;
    return Array.isArray(wrapped?.data) ? (wrapped.data as Workspace[]) : [];
  }, [rawMyWorkspaces]);

  const canCreateRecurring = useMemo(() => {
    if (isAdminPath) return true;
    if (!currentUserId) return false;
    return workspaces.some((ws) =>
      (ws.workspaceUsers || []).some(
        (u) =>
          String(u.userId || u.user?.id || "") === currentUserId &&
          isManager(u.workspaceRole)
      )
    );
  }, [isAdminPath, currentUserId, workspaces]);

  const myQuery = useMyRecurringMeetings(workspaceFilter || undefined, {
    enabled: !isAdminPath,
  });
  const allQuery = useRecurringMeetings(workspaceFilter || undefined, {
    enabled: isAdminPath,
  });
  const activeQuery = isAdminPath ? allQuery : myQuery;
  const { data: schedules = [], isLoading, isFetching, refetch } = activeQuery;

  const updateMutation = useUpdateRecurringMeeting();

  const activeCount = useMemo(
    () => schedules.filter((s) => s.isActive).length,
    [schedules]
  );
  const pausedCount = useMemo(
    () => schedules.filter((s) => !s.isActive).length,
    [schedules]
  );

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schedules
      .filter((s) => {
        const matchSearch =
          !q ||
          s.title.toLowerCase().includes(q) ||
          (s.description && s.description.toLowerCase().includes(q)) ||
          (s.workspace?.name && s.workspace.name.toLowerCase().includes(q));
        const matchStatus =
          statusFilter === "ALL" ||
          (statusFilter === "ACTIVE" ? s.isActive : !s.isActive);
        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        const tA = new Date(a.createdAt || 0).getTime();
        const tB = new Date(b.createdAt || 0).getTime();
        return tB - tA;
      });
  }, [schedules, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSchedules.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedSchedules = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSchedules.slice(start, start + PAGE_SIZE);
  }, [filteredSchedules, safePage]);

  const handleToggleActive = (schedule: RecurringMeeting) => {
    setTogglingId(schedule.id);
    updateMutation.mutate(
      {
        id: schedule.id,
        data: { isActive: !schedule.isActive },
      },
      {
        onSettled: () => setTogglingId(null),
      }
    );
  };

  const handleOpenCreate = () => {
    setEditingSchedule(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (schedule: RecurringMeeting) => {
    setEditingSchedule(schedule);
    setIsFormOpen(true);
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {tr("Lịch họp định kỳ", "Recurring Meetings")}
            </h1>
            <span className="inline-flex items-center rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-xs font-semibold text-primary">
              {schedules.length} {tr("lịch", "schedules")}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Thiết lập lịch tự động tạo cuộc họp định kỳ và tự động thêm thành viên mặc định.",
              "Configure recurring schedules to automatically create meetings and assign default members."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="text-xs h-9 gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
            {tr("Làm mới", "Refresh")}
          </Button>
          {canCreateRecurring && (
            <Button
              size="sm"
              onClick={handleOpenCreate}
              className="text-xs h-9 gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="size-3.5" />
              {tr("Tạo lịch định kỳ", "New Schedule")}
            </Button>
          )}
        </div>
      </div>

      {/* Quick KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground">
            {tr("Tổng lịch định kỳ", "Total Schedules")}
          </span>
          <p className="text-xl font-extrabold text-foreground mt-0.5">
            {schedules.length}
          </p>
        </div>
        <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-2xs">
          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            {tr("Đang kích hoạt", "Active")}
          </span>
          <p className="text-xl font-extrabold text-foreground mt-0.5">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground">
            {tr("Đang tạm tắt", "Paused")}
          </span>
          <p className="text-xl font-extrabold text-foreground mt-0.5">{pausedCount}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-border/80 bg-card/90 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={tr("Tìm theo tên lịch, mô tả hoặc Workspace...", "Search schedules...")}
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-4 text-xs outline-none focus:border-primary focus:bg-background"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Folder className="size-3.5" />
            <select
              value={workspaceFilter}
              onChange={(e) => {
                setWorkspaceFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary cursor-pointer"
            >
              <option value="">{tr("Tất cả Workspace", "All Workspaces")}</option>
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <SlidersHorizontal className="size-3.5" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "PAUSED");
                setPage(1);
              }}
              className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary cursor-pointer"
            >
              <option value="ALL">
                {tr("Tất cả trạng thái", "All Statuses")} ({schedules.length})
              </option>
              <option value="ACTIVE">
                {tr("Đang bật", "Active")} ({activeCount})
              </option>
              <option value="PAUSED">
                {tr("Tạm tắt", "Paused")} ({pausedCount})
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center text-sm text-muted-foreground">
          {tr("Đang tải danh sách lịch họp định kỳ...", "Loading recurring schedules...")}
        </div>
      ) : filteredSchedules.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Repeat className="size-5" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            {tr("Chưa có lịch họp định kỳ", "No recurring schedules")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">
            {searchQuery.trim() || workspaceFilter || statusFilter !== "ALL"
              ? tr(
                  "Không tìm thấy lịch họp định kỳ nào khớp với bộ lọc hiện tại.",
                  "No recurring schedules match your current filters."
                )
              : tr(
                  "Tạo lịch định kỳ đầu tiên để hệ thống tự động tạo cuộc họp và thêm sẵn thành viên.",
                  "Create your first recurring schedule to automate meeting creation."
                )}
          </p>
          {canCreateRecurring &&
            !searchQuery.trim() &&
            !workspaceFilter &&
            statusFilter === "ALL" && (
              <Button
                size="sm"
                onClick={handleOpenCreate}
                className="mt-4 text-xs h-9 gap-1.5 rounded-xl cursor-pointer"
              >
                <Plus className="size-3.5" />
                {tr("Tạo lịch định kỳ", "Create Schedule")}
              </Button>
            )}
        </div>
      ) : (
        <div className="space-y-3">
          <RecurringMeetingTable
            schedules={paginatedSchedules}
            togglingId={togglingId}
            onView={(item) => setDetailSchedule(item)}
            onEdit={handleOpenEdit}
            onToggleActive={handleToggleActive}
            onDelete={(item) => setDeletingSchedule(item)}
          />

          {filteredSchedules.length > PAGE_SIZE && (
            <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
              <span>
                {tr("Hiển thị", "Showing")}{" "}
                <strong className="text-foreground">
                  {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredSchedules.length)}
                </strong>{" "}
                {tr("trên tổng số", "of")}{" "}
                <strong className="text-foreground">{filteredSchedules.length}</strong>{" "}
                {tr("lịch", "schedules")}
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

      {/* Modals */}
      <RecurringMeetingFormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        schedule={editingSchedule}
        defaultWorkspaceId={workspaceFilter || undefined}
      />

      <RecurringMeetingDetailModal
        schedule={detailSchedule}
        open={Boolean(detailSchedule)}
        onOpenChange={(open) => {
          if (!open) setDetailSchedule(null);
        }}
        onEdit={handleOpenEdit}
        onToggleActive={handleToggleActive}
        onDelete={(item) => setDeletingSchedule(item)}
      />

      <RecurringMeetingDeleteModal
        schedule={deletingSchedule}
        open={Boolean(deletingSchedule)}
        onOpenChange={(open) => {
          if (!open) setDeletingSchedule(null);
        }}
      />
    </div>
  );
}
