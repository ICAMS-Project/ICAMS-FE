import { useState, useMemo } from "react";
import {
  Search,
  FileEdit,
  Eye,
  Trash2,
  RefreshCw,
  Plus,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { RevisionStatusBadge } from "./RevisionStatusBadge";
import { RevisionDetailModal } from "./RevisionDetailModal";
import { EditRevisionModal } from "./EditRevisionModal";
import {
  useUpdateRequestRevision,
  useDeleteRequestRevision,
} from "../hooks";
import type { RequestRevision, RequestRevisionStatus } from "../types";
import { cn } from "@/lib/utils";

export interface RevisionListTableProps {
  revisions: RequestRevision[];
  isLoading?: boolean;
  statusFilter?: string;
  onStatusFilterChange?: (status?: string) => void;
  onCreateClick?: () => void;
}

const statusTabs = [
  { key: undefined, label: "Tất cả" },
  { key: "pending", label: "Chờ xử lý" },
  { key: "yes", label: "Hoàn thành" },
  { key: "no", label: "Từ chối" },
];

export function RevisionListTable({
  revisions,
  isLoading,
  statusFilter,
  onStatusFilterChange,
  onCreateClick,
}: RevisionListTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRevision, setSelectedRevision] =
    useState<RequestRevision | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const updateMutation = useUpdateRequestRevision();
  const deleteMutation = useDeleteRequestRevision();

  const filteredRevisions = useMemo(() => {
    return revisions.filter((rev) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;

      const contentMatch = (rev.content || "").toLowerCase().includes(q);
      const meetingTitle = (rev.meetingRecord as any)?.title || "";
      const meetingMatch = meetingTitle.toLowerCase().includes(q);
      const managerName =
        (rev.manager as any)?.fullName || (rev.manager as any)?.email || "";
      const managerMatch = managerName.toLowerCase().includes(q);
      const secName =
        (rev.secretary as any)?.fullName || (rev.secretary as any)?.email || "";
      const secMatch = secName.toLowerCase().includes(q);

      return contentMatch || meetingMatch || managerMatch || secMatch;
    });
  }, [revisions, searchQuery]);

  const handleDelete = (rev: RequestRevision) => {
    if (
      window.confirm("Bạn có chắc chắn muốn xóa yêu cầu chỉnh sửa này không?")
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
                onClick={() => onStatusFilterChange?.(tab.key)}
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
              placeholder="Tìm theo nội dung, cuộc họp..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
              <span>Tạo yêu cầu</span>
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
                <th className="py-3 px-4">Cuộc họp</th>
                <th className="py-3 px-4">Nội dung yêu cầu</th>
                <th className="py-3 px-4">Thư ký gửi / Quản lý duyệt</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4">Ngày tạo</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="size-4 animate-spin text-primary" />
                      <span>Đang tải danh sách yêu cầu chỉnh sửa...</span>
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
                        Không có yêu cầu chỉnh sửa nào
                      </p>
                      <p className="text-[11px]">
                        {searchQuery
                          ? "Không tìm thấy kết quả phù hợp với từ khóa tìm kiếm."
                          : "Hiện tại chưa có yêu cầu sửa đổi biên bản nào trong hệ thống."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRevisions.map((rev) => {
                  const meetingTitle =
                    (rev.meetingRecord as any)?.title ||
                    `Cuộc họp ID: ${rev.meetingRecordId.slice(0, 8)}...`;
                  const managerName =
                    (rev.manager as any)?.fullName ||
                    (rev.manager as any)?.email ||
                    rev.managerId.slice(0, 8);
                  const secretaryName =
                    (rev.secretary as any)?.fullName ||
                    (rev.secretary as any)?.email ||
                    rev.secretaryId.slice(0, 8);
                  const dateStr = rev.createdAt
                    ? new Date(rev.createdAt).toLocaleDateString("vi-VN")
                    : "-";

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
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {rev.meetingRecordId.slice(0, 8)}...
                        </span>
                      </td>

                      {/* Content snippet */}
                      <td className="py-3 px-4 align-top max-w-[320px]">
                        <p className="text-foreground leading-relaxed line-clamp-2">
                          {rev.content || (
                            <span className="italic text-muted-foreground">
                              (Không có nội dung đính kèm)
                            </span>
                          )}
                        </p>
                      </td>

                      {/* Secretary and Manager */}
                      <td className="py-3 px-4 align-top text-[11px] space-y-1">
                        <div>
                          <span className="text-muted-foreground">Thư ký gửi: </span>
                          <strong className="text-foreground">{secretaryName}</strong>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Quản lý duyệt: </span>
                          <strong className="text-foreground">{managerName}</strong>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 align-top space-y-1.5">
                        <RevisionStatusBadge status={rev.status} />
                        <select
                          value={rev.status}
                          onChange={(e) =>
                            updateMutation.mutate({
                              id: rev.id,
                              data: {
                                status: e.target.value as RequestRevisionStatus,
                                meetingRecordId: rev.meetingRecordId,
                              },
                            })
                          }
                          disabled={updateMutation.isPending}
                          className="h-6.5 rounded-lg border border-input bg-background px-2 text-[10px] font-semibold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring block"
                        >
                          <option value="pending">Chờ xử lý</option>
                          <option value="yes">Hoàn thành</option>
                          <option value="no">Từ chối</option>
                        </select>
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
                            title="Xem chi tiết"
                          >
                            <Eye className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setSelectedRevision(rev);
                              setIsEditOpen(true);
                            }}
                            className="size-7 text-muted-foreground hover:text-foreground"
                            title="Chỉnh sửa nội dung"
                          >
                            <FileEdit className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(rev)}
                            disabled={deleteMutation.isPending}
                            className="size-7 text-destructive hover:bg-destructive/10"
                            title="Xóa yêu cầu"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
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
