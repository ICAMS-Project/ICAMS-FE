import { useState } from "react";
import {
  FileText,
  Copy,
  Check,
  Calendar,
  Clock,
  User,
  Shield,
  Trash2,
  Edit,
  MailCheck,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { RevisionStatusBadge } from "./RevisionStatusBadge";
import {
  useUpdateRequestRevision,
  useDeleteRequestRevision,
} from "../hooks";
import type { RequestRevision, RequestRevisionStatus } from "../types";

export interface RevisionDetailModalProps {
  revision: RequestRevision | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEditClick?: (revision: RequestRevision) => void;
  onApproved?: () => void;
}

export function RevisionDetailModal({
  revision,
  open,
  onOpenChange,
  onEditClick,
  onApproved,
}: RevisionDetailModalProps) {
  const [copied, setCopied] = useState(false);

  const updateMutation = useUpdateRequestRevision();
  const deleteMutation = useDeleteRequestRevision({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  if (!revision) return null;

  const handleCopyId = () => {
    if (revision.id) {
      navigator.clipboard.writeText(revision.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleQuickStatusChange = (newStatus: RequestRevisionStatus) => {
    updateMutation.mutate(
      {
        id: revision.id,
        data: { status: newStatus, meetingRecordId: revision.meetingRecordId },
      },
      {
        onSuccess: () => {
          if (newStatus === "yes") {
            onApproved?.();
          }
        },
      }
    );
  };

  const handleDelete = () => {
    if (
      window.confirm("Bạn có chắc chắn muốn xóa yêu cầu chỉnh sửa biên bản này?")
    ) {
      deleteMutation.mutate(revision.id);
    }
  };

  const meeting = revision.meetingRecord;
  const manager = revision.manager;
  const secretary = revision.secretary;

  const createdAtStr = revision.createdAt
    ? new Date(revision.createdAt).toLocaleString("vi-VN")
    : null;
  const updatedAtStr = revision.updatedAt
    ? new Date(revision.updatedAt).toLocaleString("vi-VN")
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border shadow-xl">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText className="size-5 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Chi tiết yêu cầu chỉnh sửa
                </DialogTitle>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground font-mono">
                  <span>ID: {revision.id.slice(0, 10)}...</span>
                  <button
                    onClick={handleCopyId}
                    className="hover:text-foreground inline-flex items-center"
                    title="Sao chép ID"
                  >
                    {copied ? (
                      <Check className="size-3 text-emerald-500" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                  </button>
                </div>
              </div>
            </div>
            <RevisionStatusBadge status={revision.status} />
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          {/* Meeting Info */}
          <div className="p-3 rounded-xl bg-muted/40 border border-border/70 space-y-1">
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="size-3 text-primary" />
              <span>Biên bản cuộc họp liên kết</span>
            </div>
            <p className="font-semibold text-foreground text-sm">
              {meeting?.title || `Cuộc họp ID: ${revision.meetingRecordId}`}
            </p>
            {meeting?.scheduledStart && (
              <p className="text-[11px] text-muted-foreground">
                Thời gian họp:{" "}
                {new Date(meeting.scheduledStart).toLocaleString("vi-VN")}
              </p>
            )}
          </div>

          {/* Members Responsible */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-background border border-border space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                <User className="size-3 text-blue-500" />
                <span>Thư ký gửi yêu cầu (Secretary)</span>
              </span>
              <p className="font-semibold text-foreground truncate">
                {(secretary as any)?.fullName || (secretary as any)?.email || revision.secretaryId}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-background border border-border space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                <Shield className="size-3 text-amber-500" />
                <span>Quản lý phê duyệt (Manager)</span>
              </span>
              <p className="font-semibold text-foreground truncate">
                {(manager as any)?.fullName || (manager as any)?.email || revision.managerId}
              </p>
            </div>
          </div>

          {/* Content Description */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              Chỉ dẫn nội dung cần chỉnh sửa:
            </span>
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border text-foreground leading-relaxed whitespace-pre-wrap">
              {revision.content || (
                <span className="italic text-muted-foreground">
                  (Không có nội dung đính kèm)
                </span>
              )}
            </div>
          </div>

          {/* Timestamps */}
          {(createdAtStr || updatedAtStr) && (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1 pt-1">
              {createdAtStr && (
                <span className="flex items-center gap-1">
                  <Clock className="size-3" />
                  Tạo: {createdAtStr}
                </span>
              )}
              {updatedAtStr && <span>Cập nhật: {updatedAtStr}</span>}
            </div>
          )}

          {/* Quick Status Workflow Action Buttons */}
          <div className="p-2.5 rounded-xl bg-muted/40 border border-border/80 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-muted-foreground">
              Đổi nhanh tiến độ:
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleQuickStatusChange("yes")}
                disabled={updateMutation.isPending || revision.status === "yes"}
                className="h-7 text-[10px] px-2.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10 border-emerald-500/30 cursor-pointer"
              >
                Hoàn thành
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleQuickStatusChange("no")}
                disabled={updateMutation.isPending || revision.status === "no"}
                className="h-7 text-[10px] px-2.5 text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 border-rose-500/30 cursor-pointer"
              >
                Từ chối
              </Button>
            </div>
          </div>

          {revision.status === "yes" && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs animate-in fade-in">
              <MailCheck className="size-4 shrink-0 text-emerald-600" />
              <span>
                Biên bản đã được tự động phê duyệt. Tệp PDF đã được tạo và gửi về email, vui lòng kiểm tra hộp thư của bạn!
              </span>
            </div>
          )}
        </div>

        <DialogFooter className="flex items-center justify-between gap-2 pt-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="h-8 text-xs text-destructive hover:bg-destructive/10 gap-1.5"
          >
            <Trash2 className="size-3.5" />
            <span>Xóa</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onEditClick?.(revision);
              }}
              className="h-8 text-xs gap-1.5"
            >
              <Edit className="size-3.5" />
              <span>Sửa</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 text-xs"
            >
              Đóng
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
