import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { useTranslation } from "@/shared/i18n";
import { useDeleteEmailLog, useEmailLogs } from "../hooks";
import type { EmailLog } from "../types";
import { EmailLogDetailModal } from "../components/EmailLogDetailModal";
import { EmailLogFormModal } from "../components/EmailLogFormModal";

export default function AdminEmailLogsPage() {
  const { tr, isEnglish } = useTranslation();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "success" | "failed" | "unknown"
  >("ALL");

  const [detailLog, setDetailLog] = useState<EmailLog | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<EmailLog | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmailLog | null>(null);

  const { data, isLoading, isFetching, error, refetch } = useEmailLogs({
    page,
    limit,
  });

  const deleteMutation = useDeleteEmailLog();

  const logs = useMemo(() => data?.data || [], [data]);
  const meta = data?.meta;

  const filteredLogs = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return logs.filter((item) => {
      const normalizedStatus = (item.sendStatus || "").trim().toLowerCase();
      if (statusFilter === "success" && normalizedStatus !== "success") {
        return false;
      }
      if (
        statusFilter === "failed" &&
        normalizedStatus !== "failed" &&
        normalizedStatus !== "error"
      ) {
        return false;
      }
      if (
        statusFilter === "unknown" &&
        (normalizedStatus === "success" ||
          normalizedStatus === "failed" ||
          normalizedStatus === "error")
      ) {
        return false;
      }
      if (!query) return true;
      const email = (item.receiverEmail || "").toLowerCase();
      const title = (item.meetingMinutes?.title || "").toLowerCase();
      const mId = (item.meetingMinutes?.id || item.meetingMinutesId || "").toLowerCase();
      return email.includes(query) || title.includes(query) || mId.includes(query);
    });
  }, [logs, searchTerm, statusFilter]);

  const successCount = useMemo(
    () =>
      logs.filter((l) => (l.sendStatus || "").toLowerCase() === "success")
        .length,
    [logs]
  );
  const otherCount = logs.length - successCount;

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Mail className="size-4" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {tr("Nhật ký gửi Email", "Email Logs")}
            </h1>
            {meta && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                {meta.total} {tr("bản ghi", "logs")}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Theo dõi lịch sử gửi email biên bản cuộc họp, trạng thái chuyển phát và quản lý bản ghi.",
              "Monitor meeting minutes email delivery history, status, and log records."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 text-xs gap-1.5"
          >
            <RefreshCw
              className={`size-3.5 ${
                isFetching ? "animate-spin text-primary" : "text-muted-foreground"
              }`}
            />
            <span>{tr("Làm mới", "Refresh")}</span>
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingLog(null);
              setFormOpen(true);
            }}
            className="h-9 text-xs gap-1.5 shadow-sm"
          >
            <Plus className="size-3.5" />
            <span>{tr("Tạo log mới", "New Log")}</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {tr("Tổng số bản ghi", "Total Logs")}
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {meta?.total ?? logs.length}
            </p>
          </div>
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Mail className="size-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {tr("Thành công (trang này)", "Success (this page)")}
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {successCount}
            </p>
          </div>
          <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="size-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {tr("Lỗi / Chưa xác định", "Failed / Unknown")}
            </p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
              {otherCount}
            </p>
          </div>
          <div className="size-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <XCircle className="size-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={tr(
                "Tìm theo email người nhận, tiêu đề biên bản...",
                "Search by receiver email or minutes title..."
              )}
              className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-8 text-xs outline-none focus:border-primary focus:bg-background"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground mr-0.5">
            <SlidersHorizontal className="size-3.5" />
            <span>{tr("Trạng thái:", "Status:")}</span>
          </div>
          <div className="inline-flex items-center rounded-xl border border-border/80 bg-muted/40 p-1 gap-1 flex-wrap">
            {(
              [
                { value: "ALL", label: tr("Tất cả", "All"), dot: "bg-primary" },
                { value: "success", label: tr("Thành công", "Success"), dot: "bg-emerald-500" },
                { value: "failed", label: tr("Thất bại", "Failed"), dot: "bg-destructive" },
                { value: "unknown", label: tr("Chưa xác định", "Unknown"), dot: "bg-amber-500" },
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-background text-foreground shadow-xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                  }`}
                >
                  <span className={`size-1.5 rounded-full ${opt.dot}`} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {(searchTerm || statusFilter !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 text-xs text-muted-foreground"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
                setPage(1);
              }}
            >
              {tr("Đặt lại", "Reset")}
            </Button>
          )}
        </div>
      </div>

      {/* Table Content */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-xs">
          <LoadingSpinner />
          <p className="mt-3 text-xs text-muted-foreground">
            {tr("Đang tải nhật ký gửi email...", "Loading email logs...")}
          </p>
        </div>
      ) : error ? (
        <ErrorState
          title={tr("Không thể tải nhật ký email", "Failed to load email logs")}
          description={tr(
            "Vui lòng kiểm tra kết nối máy chủ và thử lại.",
            "Please check server connection and try again."
          )}
        />
      ) : filteredLogs.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 shadow-xs">
          <EmptyState
            title={tr("Không có bản ghi log email nào", "No email logs found")}
            description={tr(
              "Chưa có lịch sử gửi email phù hợp với bộ lọc hiện tại.",
              "No email delivery records match the current filters."
            )}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 border-b border-border/70 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="py-3.5 px-4">{tr("Người nhận", "Receiver")}</th>
                  <th className="py-3.5 px-4">{tr("Biên bản cuộc họp", "Meeting Minutes")}</th>
                  <th className="py-3.5 px-4">{tr("Trạng thái", "Status")}</th>
                  <th className="py-3.5 px-4">{tr("Thời gian gửi", "Sent At")}</th>
                  <th className="py-3.5 px-4 text-right">{tr("Thao tác", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredLogs.map((log) => {
                  const statusVal = (log.sendStatus || "").trim().toLowerCase();
                  const isSuccess = statusVal === "success";
                  const isFailed = statusVal === "failed" || statusVal === "error";

                  return (
                    <tr
                      key={log.id}
                      onClick={() => setDetailLog(log)}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Mail className="size-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground font-mono truncate max-w-[240px]">
                              {log.receiverEmail || (
                                <span className="text-muted-foreground italic font-sans">
                                  {tr("Không có email", "No email")}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        {log.meetingMinutes ? (
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-foreground truncate">
                                {log.meetingMinutes.title || tr("Không có tiêu đề", "Untitled")}
                              </p>
                              {log.meetingMinutes.version !== undefined && (
                                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                                  v{log.meetingMinutes.version}
                                </span>
                              )}
                            </div>
                            {log.meetingMinutes.participants && (
                              <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                {log.meetingMinutes.participants}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic">
                            {tr("Không gắn biên bản", "No minutes attached")}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge
                          variant="secondary"
                          className={`gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                            isSuccess
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                              : isFailed
                              ? "bg-destructive/10 text-destructive border-destructive/25"
                              : "bg-muted text-muted-foreground border-border"
                          }`}
                        >
                          <span className="size-1.5 rounded-full bg-current" />
                          {isSuccess
                            ? tr("Thành công", "Success")
                            : isFailed
                            ? tr("Thất bại", "Failed")
                            : log.sendStatus || tr("Chưa xác định", "Unknown")}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-muted-foreground">
                        {log.sentAt
                          ? new Date(log.sentAt).toLocaleString(
                              isEnglish ? "en-GB" : "vi-VN"
                            )
                          : "—"}
                      </td>

                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
                            title={tr("Xem chi tiết", "View details")}
                            onClick={() => setDetailLog(log)}
                          >
                            <Eye className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                            title={tr("Chỉnh sửa", "Edit")}
                            onClick={() => {
                              setEditingLog(log);
                              setFormOpen(true);
                            }}
                          >
                            <Edit3 className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title={tr("Xóa", "Delete")}
                            onClick={() => setDeleteTarget(log)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <div>
              {tr("Trang", "Page")}{" "}
              <strong className="text-foreground">{meta?.page ?? page}</strong> /{" "}
              <strong className="text-foreground">{meta?.totalPages ?? 1}</strong>{" "}
              ({meta?.total ?? filteredLogs.length} {tr("bản ghi", "logs")})
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  disabled={!meta?.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  disabled={!meta?.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>

              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs outline-none focus:border-primary"
              >
                <option value={10}>10 / {tr("trang", "page")}</option>
                <option value={20}>20 / {tr("trang", "page")}</option>
                <option value={50}>50 / {tr("trang", "page")}</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      <EmailLogDetailModal
        logId={detailLog?.id ?? null}
        initialLog={detailLog}
        open={Boolean(detailLog)}
        onOpenChange={(open) => {
          if (!open) setDetailLog(null);
        }}
      />

      {/* Create / Edit Modal */}
      <EmailLogFormModal
        key={editingLog?.id ?? (formOpen ? "create" : "closed")}
        editingLog={editingLog}
        open={formOpen}
        onOpenChange={setFormOpen}
      />

      {/* Delete Confirm Modal */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <div className="flex size-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
                <AlertTriangle className="size-4" />
              </div>
              {tr("Xác nhận xóa nhật ký email", "Confirm Delete Email Log")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              {tr(
                "Bạn có chắc chắn muốn xóa bản ghi log email gửi tới",
                "Are you sure you want to delete the email log for"
              )}{" "}
              <span className="font-semibold text-foreground font-mono">
                {deleteTarget?.receiverEmail || deleteTarget?.id}
              </span>
              ?
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteTarget(null)}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={handleConfirmDelete}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang xóa...", "Deleting...")}
                </>
              ) : (
                tr("Xóa bản ghi", "Delete Log")
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
