import { useState, useMemo } from "react";
import {
  Search,
  FileEdit,
  Eye,
  Trash2,
  RefreshCw,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { RevisionStatusBadge } from "./RevisionStatusBadge";
import { RevisionDetailModal } from "./RevisionDetailModal";
import { EditRevisionModal } from "./EditRevisionModal";
import {
  useDeleteRequestRevision,
} from "../hooks";
import type { RequestRevision } from "../types";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/lib/utils";

export interface RevisionListTableProps {
  revisions: RequestRevision[];
  isLoading?: boolean;
  statusFilter?: string;
  onStatusFilterChange?: (status?: string) => void;
  onCreateClick?: () => void;
}

export function RevisionListTable({
  revisions,
  isLoading,
  statusFilter,
  onStatusFilterChange,
  onCreateClick,
}: RevisionListTableProps) {
  const { tr, isEnglish } = useTranslation();
  const statusTabs = [
    { key: undefined, label: tr("Tất cả", "All") },
    { key: "pending", label: tr("Chờ xử lý", "Pending") },
    { key: "ok", label: tr("Chờ Manager", "Host Accepted") },
    { key: "yes", label: tr("Hoàn thành", "Completed") },
    { key: "no", label: tr("Từ chối", "Rejected") },
  ];
  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRevision, setSelectedRevision] =
    useState<RequestRevision | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const deleteMutation = useDeleteRequestRevision();

  const filteredRevisions = useMemo(() => {
    return revisions.filter((rev) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;

      const contentMatch = (rev.content || "").toLowerCase().includes(q);
      const meetingTitle = (rev.meetingRecord as { title?: string } | undefined)?.title || "";
      const meetingMatch = meetingTitle.toLowerCase().includes(q);
      const mgr = (rev.reviewer || rev.manager) as { fullName?: string; email?: string } | undefined;
      const managerName = mgr?.fullName || mgr?.email || "";
      const managerMatch = managerName.toLowerCase().includes(q);
      const sec = (rev.sender || rev.secretary) as { fullName?: string; email?: string } | undefined;
      const secName = sec?.fullName || sec?.email || "";
      const secMatch = secName.toLowerCase().includes(q);

      return contentMatch || meetingMatch || managerMatch || secMatch;
    });
  }, [revisions, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRevisions.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRevisions = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRevisions.slice(start, start + pageSize);
  }, [filteredRevisions, safePage, pageSize]);

  const handleDelete = (rev: RequestRevision) => {
    if (
      window.confirm(tr("Bạn có chắc chắn muốn xóa yêu cầu chỉnh sửa này không?", "Are you sure you want to delete this revision request?"))
    ) {
      deleteMutation.mutate(rev.id);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={String(tab.key)}
                onClick={() => {
                  setCurrentPage(1);
                  onStatusFilterChange?.(tab.key);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Create Button */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              placeholder={tr("Tìm theo nội dung, cuộc họp...", "Search by content, meeting...")}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-8.5 h-8.5 text-xs bg-background rounded-xl"
            />
          </div>

          {onCreateClick && (
            <Button
              type="button"
              size="sm"
              onClick={onCreateClick}
              className="h-8.5 px-3 text-xs gap-1.5 font-semibold rounded-xl shrink-0"
            >
              <Plus className="size-3.5" />
              <span>{tr("Tạo yêu cầu", "Create Request")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-4">{tr("Thông tin cuộc họp", "Meeting Information")}</th>
                <th className="py-3 px-4">{tr("Nội dung yêu cầu", "Request Content")}</th>
                <th className="py-3 px-4">{tr("Người gửi / Người xử lý", "Sender / Handler")}</th>
                <th className="py-3 px-4">{tr("Trạng thái", "Status")}</th>
                <th className="py-3 px-4">{tr("Ngày tạo", "Created Date")}</th>
                <th className="py-3 px-4 text-right">{tr("Thao tác", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="size-4 animate-spin text-primary" />
                      <span>{tr("Đang tải danh sách yêu cầu chỉnh sửa...", "Loading revision requests...")}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRevisions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    <div className="max-w-xs mx-auto space-y-2">
                      <div className="size-10 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground">
                        <FileEdit className="size-5" />
                      </div>
                      <p className="font-semibold text-foreground text-sm">
                        {tr("Không có yêu cầu chỉnh sửa nào", "No revision requests")}
                      </p>
                      <p className="text-[11px]">
                        {searchQuery
                          ? tr("Không tìm thấy kết quả phù hợp với từ khóa tìm kiếm.", "No matching results found for your search.")
                          : tr("Hiện tại chưa có yêu cầu sửa đổi biên bản nào trong hệ thống.", "There are currently no minutes revision requests in the system.")}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRevisions.map((rev) => {
                  const meetingTitle =
                    (rev.meetingRecord as { title?: string } | undefined)?.title ||
                    `${tr("Cuộc họp ID:", "Meeting ID:")} ${rev.meetingRecordId.slice(0, 8)}...`;
                  const mgr = (rev.reviewer || rev.manager) as { fullName?: string; email?: string } | undefined;
                  const managerName =
                    mgr?.fullName ||
                    mgr?.email ||
                    tr("Người xử lý", "Handler");
                  const sec = (rev.sender || rev.secretary) as { fullName?: string; email?: string } | undefined;
                  const secretaryName =
                    sec?.fullName ||
                    sec?.email ||
                    tr("Người gửi", "Sender");
                  const cleanContent = (rev.content || "")
                    .replace(/<!--ADD_MEMBER_METADATA:[\s\S]*?-->/g, "")
                    .trim();
                  const dateStr = rev.createdAt
                    ? new Date(rev.createdAt).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN")
                    : "-";
                  const normStatus = (rev.status || "").toLowerCase();
                  const isFinalStatus =
                    normStatus === "approved" ||
                    normStatus === "yes" ||
                    normStatus === "completed" ||
                    normStatus === "no" ||
                    normStatus === "rejected";

                  return (
                    <tr
                      key={rev.id}
                      className="hover:bg-muted/30 transition-colors group"
                    >
                      {/* Meeting info */}
                      <td className="py-3 px-4 align-top max-w-[200px]">
                        <p className="font-semibold text-foreground truncate">
                          {meetingTitle}
                        </p>
                      </td>

                      {/* Content snippet */}
                      <td className="py-3 px-4 align-top max-w-[320px]">
                        <p className="text-foreground leading-relaxed line-clamp-2">
                          {cleanContent || (
                            <span className="italic text-muted-foreground">
                              {tr("(Không có nội dung đính kèm)", "(No content attached)")}
                            </span>
                          )}
                        </p>
                      </td>

                      {/* Sender and Handler */}
                      <td className="py-3 px-4 align-top text-[11px] space-y-1">
                        <div>
                          <span className="text-muted-foreground">{tr("Người gửi:", "Sender:")} </span>
                          <strong className="text-foreground">{secretaryName}</strong>
                        </div>
                        <div>
                          <span className="text-muted-foreground">{tr("Người xử lý:", "Handler:")} </span>
                          <strong className="text-foreground">{managerName}</strong>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 align-top">
                        <RevisionStatusBadge status={rev.status} />
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 align-top font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {dateStr}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setSelectedRevision(rev);
                              setIsDetailOpen(true);
                            }}
                            className="size-7 text-muted-foreground hover:text-foreground"
                            title={tr("Xem chi tiết", "View details")}
                          >
                            <Eye className="size-3.5" />
                          </Button>
                          {!isFinalStatus && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedRevision(rev);
                                  setIsEditOpen(true);
                                }}
                                className="size-7 text-muted-foreground hover:text-foreground"
                                title={tr("Chỉnh sửa nội dung", "Edit content")}
                              >
                                <FileEdit className="size-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDelete(rev)}
                                disabled={deleteMutation.isPending}
                                className="size-7 text-destructive hover:bg-destructive/10"
                                title={tr("Xóa yêu cầu", "Delete request")}
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredRevisions.length > 0 && (
          <div className="px-4 py-3 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <div>
              {tr("Hiển thị", "Showing")}{" "}
              <strong className="text-foreground">
                {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredRevisions.length)}
              </strong>{" "}
              {tr("trong số", "of")}{" "}
              <strong className="text-foreground">{filteredRevisions.length}</strong>{" "}
              {tr("yêu cầu", "requests")}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  disabled={safePage <= 1}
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
                  disabled={safePage >= totalPages}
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
        )}
      </div>

      {/* Modals */}
      <RevisionDetailModal
        revision={
          revisions.find((r) => r.id === selectedRevision?.id) ||
          selectedRevision
        }
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        onEditClick={(rev) => {
          setSelectedRevision(rev);
          setIsEditOpen(true);
        }}
      />

      <EditRevisionModal
        revision={selectedRevision}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
      />
    </div>
  );
}
