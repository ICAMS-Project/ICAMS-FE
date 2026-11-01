import { useState, useMemo } from "react";
import {
  FileEdit,
  Plus,
  Clock,
  RefreshCw,
  Eye,
  CheckCheck,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { RevisionStatusBadge } from "./RevisionStatusBadge";
import { CreateRevisionModal } from "./CreateRevisionModal";
import { EditRevisionModal } from "./EditRevisionModal";
import { RevisionDetailModal } from "./RevisionDetailModal";
import { useRequestRevisions, useUpdateRequestRevision } from "../hooks";
import { useTranslation } from "@/shared/i18n";
import type { RequestRevision } from "../types";
import { cn } from "@/lib/utils";

export interface MeetingRevisionsCardProps {
  meetingRecordId: string;
  meetingTitle?: string;
  managers?: Array<{ id: string; fullName?: string; email?: string }>;
  secretaries?: Array<{ id: string; fullName?: string; email?: string }>;
  canCreate?: boolean;
  onApproved?: () => void;
  className?: string;
}

export function MeetingRevisionsCard({
  meetingRecordId,
  meetingTitle,
  managers,
  secretaries,
  canCreate = true,
  onApproved,
  className,
}: MeetingRevisionsCardProps) {
  const { tr, isEnglish } = useTranslation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRevision, setSelectedRevision] =
    useState<RequestRevision | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const { data: revisions = [], isLoading } = useRequestRevisions({
    meetingRecordId,
  });

  const updateMutation = useUpdateRequestRevision();

  const sortedRevisions = useMemo(() => {
    return [...revisions].sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  }, [revisions]);

  const pendingCount = useMemo(() => {
    return revisions.filter((r) => r.status === "pending" || r.status === "in_progress").length;
  }, [revisions]);

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-4 shadow-xs space-y-4",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
            <FileEdit className="size-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-foreground">
                {tr("Yêu cầu chỉnh sửa biên bản", "Minutes Revision Requests")}
              </h4>
              {revisions.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground border border-border">
                  {revisions.length}
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {pendingCount > 0
                ? tr(
                    `Có ${pendingCount} yêu cầu đang chờ Quản lý phê duyệt`,
                    `${pendingCount} request(s) pending Manager approval`
                  )
                : tr(
                    "Thư ký gửi yêu cầu chỉnh sửa biên bản đến Quản lý xét duyệt",
                    "Secretary sends minutes revision requests to Manager for review"
                  )}
            </p>
          </div>
        </div>

        {canCreate && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setIsCreateOpen(true)}
            className="h-8 text-xs font-semibold gap-1.5 rounded-xl border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>{tr("Thêm yêu cầu", "Add Request")}</span>
          </Button>
        )}
      </div>

      {/* Content List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-6 text-xs text-muted-foreground gap-2">
          <RefreshCw className="size-3.5 animate-spin" />
          <span>{tr("Đang tải danh sách yêu cầu chỉnh sửa...", "Loading revision requests...")}</span>
        </div>
      ) : sortedRevisions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/80 p-5 text-center space-y-2 bg-muted/20">
          <FileEdit className="size-6 text-muted-foreground mx-auto opacity-50" />
          <p className="text-xs font-medium text-foreground">
            {tr("Chưa có yêu cầu chỉnh sửa nào", "No revision requests yet")}
          </p>
          <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
            {tr(
              "Nếu biên bản AI tóm tắt cần bổ sung thông tin hoặc điều chỉnh quyết định, Thư ký có thể tạo yêu cầu gửi Quản lý (Manager) tại đây.",
              "If the AI-summarized minutes need additional details or decision adjustments, the Secretary can create a request for the Manager here."
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sortedRevisions.map((rev) => {
            const managerName =
              (rev.manager as any)?.fullName ||
              (rev.manager as any)?.email ||
              tr("Quản lý", "Manager");
            const secretaryName =
              (rev.secretary as any)?.fullName ||
              (rev.secretary as any)?.email ||
              tr("Thư ký", "Secretary");
            const dateStr = rev.createdAt
              ? new Date(rev.createdAt).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN")
              : "";

            return (
              <div
                key={rev.id}
                className="group relative rounded-xl border border-border/80 bg-background/60 p-3 hover:bg-muted/30 transition-colors text-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <RevisionStatusBadge status={rev.status} />
                    <span className="text-[11px] text-muted-foreground">
                      {tr("Thư ký gửi:", "Secretary:")} <strong className="text-foreground">{secretaryName}</strong> • {tr("Gửi Quản lý:", "Manager:")} <strong className="text-foreground">{managerName}</strong>
                    </span>
                  </div>

                  {dateStr && (
                    <span className="text-[10px] text-muted-foreground shrink-0 flex items-center gap-1 font-mono">
                      <Clock className="size-2.5" />
                      {dateStr}
                    </span>
                  )}
                </div>

                {rev.content && (
                  <p className="text-foreground text-xs leading-relaxed whitespace-pre-wrap line-clamp-2">
                    {rev.content}
                  </p>
                )}

                {/* Actions bottom bar */}
                <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[11px]">
                  <div className="flex items-center gap-2">
                    {rev.status !== "yes" && (
                      <button
                        type="button"
                        onClick={() =>
                          updateMutation.mutate(
                            {
                              id: rev.id,
                              data: {
                                status: "yes",
                                meetingRecordId: rev.meetingRecordId,
                              },
                            },
                            {
                              onSuccess: () => {
                                onApproved?.();
                              },
                            }
                          )
                        }
                        disabled={updateMutation.isPending}
                        className="text-[10px] font-semibold text-emerald-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="size-3" />
                        {tr("Hoàn thành", "Complete")}
                      </button>
                    )}
                    {rev.status !== "no" && (
                      <button
                        type="button"
                        onClick={() =>
                          updateMutation.mutate({
                            id: rev.id,
                            data: { status: "no" },
                          })
                        }
                        disabled={updateMutation.isPending}
                        className="text-[10px] font-semibold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        {tr("Từ chối", "Reject")}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRevision(rev);
                        setIsDetailOpen(true);
                      }}
                      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-[11px]"
                    >
                      <Eye className="size-3" />
                      <span>{tr("Chi tiết", "Details")}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <CreateRevisionModal
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        meetingRecordId={meetingRecordId}
        meetingTitle={meetingTitle}
        managers={managers}
        secretaries={secretaries}
      />

      <RevisionDetailModal
        revision={
          revisions.find((r) => r.id === selectedRevision?.id) ||
          selectedRevision
        }
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        onApproved={onApproved}
        onEditClick={(rev) => {
          setSelectedRevision(rev);
          setIsEditOpen(true);
        }}
      />

      <EditRevisionModal
        revision={selectedRevision}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onSuccess={(updated) => {
          if (updated?.status === "yes") {
            onApproved?.();
          }
        }}
      />
    </div>
  );
}
