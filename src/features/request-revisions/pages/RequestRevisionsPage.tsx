import { useState, useMemo } from "react";
import {
  FileEdit,
  Plus,
  Clock,
  RefreshCw,
  CheckCircle2,
  Layers,
  Filter,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  RevisionListTable,
  CreateRevisionModal,
} from "../components";
import { useRequestRevisions } from "../hooks";
import { useMeetingRecords } from "@/features/meeting-records/hooks";

export default function RequestRevisionsPage() {
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [meetingFilter, setMeetingFilter] = useState<string | undefined>(undefined);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: revisions = [], isLoading, refetch } = useRequestRevisions({
    status: statusFilter,
    meetingRecordId: meetingFilter,
  });

  const { data: allMeetings = [] } = useMeetingRecords();

  // Statistics
  const stats = useMemo(() => {
    const total = revisions.length;
    const pending = revisions.filter((r) => r.status === "pending").length;
    const inProgress = revisions.filter(
      (r) => r.status === "in_progress" || r.status === "no" || r.status === "rejected"
    ).length;
    const completed = revisions.filter(
      (r) =>
        r.status === "completed" ||
        r.status === "approved" ||
        r.status === "yes"
    ).length;
    return { total, pending, inProgress, completed };
  }, [revisions]);

  return (
    <div className="flex-1 space-y-6 p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="size-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600">
              <FileEdit className="size-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                Yêu cầu chỉnh sửa biên bản
              </h1>
              <p className="text-xs text-muted-foreground">
                Theo dõi, điều phối và xử lý các yêu cầu sửa đổi nội dung biên bản cuộc họp do Thư ký gửi đến Quản lý xét duyệt.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="h-9 text-xs gap-1.5 rounded-xl"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className="size-3.5" />
            <span>Làm mới</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="h-9 px-4 text-xs font-semibold gap-1.5 rounded-xl shadow-xs"
          >
            <Plus className="size-4" />
            <span>Tạo đề xuất mới</span>
          </Button>
        </div>
      </div>

      {/* KPI / Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Tổng yêu cầu</span>
            <Layers className="size-4" />
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.total}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Tất cả phản hồi biên bản
          </p>
        </div>

        {/* Pending */}
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-amber-600 text-xs font-semibold">
            <span>Chờ Quản lý duyệt</span>
            <Clock className="size-4" />
          </div>
          <div className="text-2xl font-bold text-amber-600">
            {stats.pending}
          </div>
          <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80">
            Đang chờ Quản lý phản hồi
          </p>
        </div>

        {/* In Progress */}
        <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-blue-600 text-xs font-semibold">
            <span>Quản lý đang xem xét</span>
            <RefreshCw className="size-4" />
          </div>
          <div className="text-2xl font-bold text-blue-600">
            {stats.inProgress}
          </div>
          <p className="text-[11px] text-blue-700/80 dark:text-blue-400/80">
            Đang trong quá trình rà soát
          </p>
        </div>

        {/* Completed */}
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-emerald-600 text-xs font-semibold">
            <span>Quản lý đã duyệt</span>
            <CheckCircle2 className="size-4" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">
            {stats.completed}
          </div>
          <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
            Đã đồng ý & hoàn tất biên bản
          </p>
        </div>
      </div>

      {/* Meeting Filter Select */}
      <div className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-muted/40 border border-border text-xs">
        <div className="flex items-center gap-2">
          <Filter className="size-4 text-muted-foreground" />
          <span className="font-semibold text-foreground">
            Lọc theo cuộc họp cụ thể:
          </span>
        </div>
        <select
          value={meetingFilter || ""}
          onChange={(e) => setMeetingFilter(e.target.value || undefined)}
          className="h-8 rounded-xl border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring max-w-xs"
        >
          <option value="">-- Tất cả cuộc họp --</option>
          {allMeetings.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </div>

      {/* Main Table */}
      <RevisionListTable
        revisions={revisions}
        isLoading={isLoading}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onCreateClick={() => setIsCreateOpen(true)}
      />

      {/* Create Modal */}
      <CreateRevisionModal
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      />
    </div>
  );
}
