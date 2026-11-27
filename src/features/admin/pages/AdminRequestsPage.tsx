import { useState, useMemo } from "react";
import {
  Eye,
  X,
  RefreshCw,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  BellRing,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { ErrorState } from "@/shared/components/common/ErrorState";
import {
  useRequestRevisions,
  useUpdateRequestRevision,
} from "@/features/request-revisions/hooks";
import { RevisionDetailModal } from "@/features/request-revisions/components";
import type { RequestRevision } from "@/features/request-revisions/types";
import { useTranslation } from "@/shared/i18n";

const isCompletedStatus = (status?: string): boolean => {
  const normalized = (status || "").trim().toLowerCase();
  return normalized === "approved" || normalized === "yes" || normalized === "completed";
};

const isRejectedStatus = (status?: string): boolean => {
  const normalized = (status || "").trim().toLowerCase();
  return normalized === "rejected" || normalized === "no";
};

const getStatusBadgeClass = (status?: string): string => {
  if (isCompletedStatus(status)) {
    return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
  }
  if (isRejectedStatus(status)) {
    return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
  }
  return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
};

const getStatusLabel = (
  status: string | undefined,
  tr: (vi: string, en: string) => string
): string => {
  if (isCompletedStatus(status)) return tr("Hoàn thành", "Completed");
  if (isRejectedStatus(status)) return tr("Từ chối", "Rejected");
  return tr("Chờ xử lý", "Pending");
};

const formatRequestContent = (content?: string): string => {
  if (!content) return "";
  return content.replace(/<!--ADD_MEMBER_METADATA:[\s\S]*?-->/g, "").trim();
};

const getUserDisplay = (
  user?: { fullName?: string; email?: string } | null
): { name: string; email: string } => ({
  name: user?.fullName?.trim() || user?.email?.trim() || "",
  email: user?.email?.trim() || "",
});

const ADMIN_VISIBLE_STATUSES = new Set(["addmember", "approved", "rejected"]);

const isActionableStatus = (status?: string): boolean =>
  !isCompletedStatus(status) && !isRejectedStatus(status);

export default function AdminRequestsPage() {
  const { tr, isEnglish } = useTranslation();
  const updateMutation = useUpdateRequestRevision();
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    status: "approved" | "rejected";
  } | null>(null);
  const [selectedRevision, setSelectedRevision] = useState<RequestRevision | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const {
    data: revisions = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useRequestRevisions();

  const visibleRevisions = useMemo(
    () =>
      revisions.filter((r) =>
        ADMIN_VISIBLE_STATUSES.has((r.status || "").trim().toLowerCase())
      ),
    [revisions]
  );

  const pendingCount = useMemo(
    () => visibleRevisions.filter((r) => isActionableStatus(r.status)).length,
    [visibleRevisions]
  );

  const filteredRequests = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return [...visibleRevisions]
      .filter((item) => {
        if (statusFilter !== "ALL") {
          if (statusFilter === "pending" && !isActionableStatus(item.status)) {
            return false;
          }
          if (statusFilter === "completed" && !isCompletedStatus(item.status)) {
            return false;
          }
          if (statusFilter === "rejected" && !isRejectedStatus(item.status)) {
            return false;
          }
        }
        if (!query) return true;

        const content = formatRequestContent(item.content).toLowerCase();
        const meetingTitle = (item.meetingInformation?.title || "").toLowerCase();
        const sender = getUserDisplay(item.sender || item.secretary);
        const reviewer = getUserDisplay(item.reviewer || item.manager);

        return (
          content.includes(query) ||
          meetingTitle.includes(query) ||
          sender.name.toLowerCase().includes(query) ||
          sender.email.toLowerCase().includes(query) ||
          reviewer.name.toLowerCase().includes(query) ||
          reviewer.email.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [visibleRevisions, searchTerm, statusFilter]);

  const totalItems = filteredRequests.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const hasPrevPage = safePage > 1;
  const hasNextPage = safePage < totalPages;
  const paginatedRequests = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRequests.slice(start, start + pageSize);
  }, [filteredRequests, safePage, pageSize]);

  const handleDecision = (
    item: RequestRevision,
    nextStatus: "approved" | "rejected"
  ) => {
    setPendingAction({ id: item.id, status: nextStatus });
    updateMutation.mutate(
      {
        id: item.id,
        data: {
          status: nextStatus,
          ...(item.meetingInformationId ? { meetingInformationId: item.meetingInformationId } : {}),
        },
      },
      {
        onSuccess: () => {
          setSelectedRevision(null);
        },
        onSettled: () => {
          setPendingAction(null);
        },
      }
    );
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {tr("Yêu cầu xét duyệt", "Requests")}
            </h1>
            {!isLoading && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                {totalItems} {tr("yêu cầu", "requests")}
              </span>
            )}
            {pendingCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <BellRing className="size-3" />
                {pendingCount} {tr("chờ xử lý", "pending")}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Theo dõi thông báo yêu cầu từ người dùng và thực hiện phê duyệt (Approved) hoặc từ chối (Rejected).",
              "Review incoming request notifications and approve or reject them."
            )}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="text-xs h-9 gap-1.5 w-fit"
        >
          <RefreshCw
            className={`size-3.5 ${isFetching ? "animate-spin text-primary" : "text-muted-foreground"}`}
          />
          <span>{tr("Làm mới", "Refresh")}</span>
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={tr(
              "Tìm theo nội dung yêu cầu, cuộc họp, người gửi...",
              "Search by request content, meeting, requester..."
            )}
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-8 text-xs outline-none focus:border-primary focus:bg-background focus:ring-1 focus:ring-ring"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={tr("Xóa tìm kiếm", "Clear search")}
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <SlidersHorizontal className="size-3.5" />
            <span>{tr("Bộ lọc:", "Filter:")}</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
          >
            <option value="ALL">{tr("Tất cả trạng thái", "All Statuses")}</option>
            <option value="pending">{tr("Chờ xử lý", "Pending")}</option>
            <option value="completed">{tr("Hoàn thành", "Completed")}</option>
            <option value="rejected">{tr("Từ chối", "Rejected")}</option>
          </select>

          {(searchTerm || statusFilter !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
                setCurrentPage(1);
              }}
              className="text-xs h-9 text-muted-foreground hover:text-foreground"
            >
              {tr("Đặt lại", "Reset")}
            </Button>
          )}
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-sm">
          <LoadingSpinner />
          <p className="mt-3 text-xs text-muted-foreground">
            {tr("Đang tải danh sách yêu cầu...", "Loading requests...")}
          </p>
        </div>
      ) : isError ? (
        <ErrorState
          title={tr("Không thể tải danh sách yêu cầu", "Failed to load requests")}
          message={
            error instanceof Error
              ? error.message
              : tr("Đã xảy ra lỗi khi tải dữ liệu.", "An error occurred while loading data.")
          }
        />
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
          <EmptyState
            title={tr("Không có yêu cầu nào", "No requests found")}
            description={tr(
              "Hiện tại chưa có thông báo yêu cầu nào cần xử lý.",
              "There are currently no request notifications to review."
            )}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted/40 border-b border-border/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 px-4">{tr("Nội dung yêu cầu", "Request")}</th>
                  <th className="py-3 px-4">{tr("Người gửi / Người duyệt", "Sender / Reviewer")}</th>
                  <th className="py-3 px-4">{tr("Ngày tạo", "Created At")}</th>
                  <th className="py-3 px-4">{tr("Trạng thái", "Status")}</th>
                  <th className="py-3 px-4 text-right">{tr("Thao tác", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-xs">
                {paginatedRequests.map((item) => {
                  const sender = getUserDisplay(item.sender || item.secretary);
                  const reviewer = getUserDisplay(item.reviewer || item.manager);
                  const cleanContent = formatRequestContent(item.content);

                  return (
                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-4 max-w-md">
                        <p className="font-semibold text-foreground line-clamp-2">
                          {cleanContent || tr("Yêu cầu xét duyệt", "Approval request")}
                        </p>
                        {item.meetingInformation?.title && (
                          <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-semibold">
                            {item.meetingInformation.title}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 min-w-[200px]">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold uppercase text-muted-foreground shrink-0">
                              {tr("Gửi:", "Sender:")}
                            </span>
                            <span
                              className="font-semibold text-foreground truncate max-w-[180px]"
                              title={sender.email || sender.name}
                            >
                              {sender.name || tr("Chưa rõ", "Unknown")}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold uppercase text-muted-foreground shrink-0">
                              {tr("Duyệt:", "Reviewer:")}
                            </span>
                            <span
                              className="text-muted-foreground truncate max-w-[180px]"
                              title={reviewer.email || reviewer.name}
                            >
                              {reviewer.name || tr("Chưa rõ", "Unknown")}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-muted-foreground font-mono">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleString(
                              isEnglish ? "en-GB" : "vi-VN",
                              {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )
                          : "-"}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                            item.status
                          )}`}
                        >
                          <span className="size-1.5 rounded-full bg-current" />
                          {getStatusLabel(item.status, tr)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedRevision(item)}
                          className="size-8 text-muted-foreground hover:text-foreground cursor-pointer"
                          title={tr("Xem chi tiết", "View details")}
                        >
                          <Eye className="size-4" />
                        </Button>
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
              {tr("Hiển thị", "Showing")}{" "}
              <strong className="text-foreground">
                {totalItems > 0 ? (safePage - 1) * pageSize + 1 : 0}–
                {Math.min(safePage * pageSize, totalItems)}
              </strong>{" "}
              {tr("trong số", "of")}{" "}
              <strong className="text-foreground">{totalItems}</strong>{" "}
              {tr("yêu cầu", "requests")}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  disabled={!hasPrevPage}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <span className="px-2 text-xs font-semibold text-foreground">
                  {safePage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  disabled={!hasNextPage}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>

              <div className="hidden sm:flex items-center gap-2">
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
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
        </div>
      )}

      <RevisionDetailModal
        revision={selectedRevision}
        open={Boolean(selectedRevision)}
        onOpenChange={(open) => {
          if (!open) setSelectedRevision(null);
        }}
        readOnly
        onAdminDecision={(nextStatus) => {
          if (selectedRevision) {
            handleDecision(selectedRevision, nextStatus);
          }
        }}
        adminPendingStatus={
          updateMutation.isPending && pendingAction?.id === selectedRevision?.id
            ? pendingAction?.status ?? null
            : null
        }
      />
    </div>
  );
}
