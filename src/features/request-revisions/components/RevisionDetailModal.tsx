import { useState } from "react";
import {
  FileText,
  Copy,
  Check,
  Calendar,
  Clock,
  User,
  Shield,
  MailCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  Zap,
  Mail,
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
import { EditRevisionModal } from "./EditRevisionModal";
import { useUpdateRequestRevision } from "../hooks";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";
import type { RequestRevision, RequestRevisionStatus } from "../types";

export interface RevisionDetailModalProps {
  revision: RequestRevision | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEditClick?: (revision: RequestRevision) => void;
  onApproved?: () => void;
  readOnly?: boolean;
  isHost?: boolean;
  isWorkspaceManager?: boolean;
  onAdminDecision?: (status: "approved" | "rejected") => void;
  adminPendingStatus?: "approved" | "rejected" | null;
}

export function RevisionDetailModal({
  revision,
  open,
  onOpenChange,
  onApproved,
  readOnly = false,
  isHost,
  isWorkspaceManager,
  onAdminDecision,
  adminPendingStatus = null,
}: RevisionDetailModalProps) {
  const { tr, isEnglish } = useTranslation();
  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const currentUserEmail = useAuthStore((s) => s.user?.email);
  const currentUserRole = useAuthStore((s) => s.user?.role || s.role);
  const isCurrentUserAdmin = isSystemAdmin(currentUserRole);
  const [copied, setCopied] = useState(false);
  const [pendingActionStatus, setPendingActionStatus] = useState<RequestRevisionStatus | null>(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);

  const updateMutation = useUpdateRequestRevision();

  if (!revision) return null;

  const normStatus = (revision.status || "").trim().toLowerCase();
  const isCompletedStatus =
    normStatus === "yes" || normStatus === "completed" || normStatus === "approved";
  const isRejectedStatus = normStatus === "no" || normStatus === "rejected";
  const isFinalStatus =
    normStatus === "ok" || isCompletedStatus || isRejectedStatus;
  const isHostStep =
    normStatus === "new" || normStatus === "pending" || normStatus === "in_progress";
  const isManagerStep =
    normStatus === "waitting" || normStatus === "waiting";
  const senderId = String(
    revision.senderId ||
      revision.secretaryId ||
      revision.sender?.id ||
      revision.secretary?.id ||
      ""
  )
    .trim()
    .toLowerCase();
  const senderEmail = String(
    revision.sender?.email || revision.secretary?.email || ""
  )
    .trim()
    .toLowerCase();
  const isCurrentUserSender =
    Boolean(
      currentUserId &&
        senderId &&
        String(currentUserId).trim().toLowerCase() === senderId
    ) ||
    Boolean(
      currentUserEmail &&
        senderEmail &&
        String(currentUserEmail).trim().toLowerCase() === senderEmail
    );
  const canActAsHost =
    isHostStep && !isCurrentUserSender && (isHost !== undefined ? isHost : true);
  // WS Manager luôn có quyền duyệt ở bước chờ Manager, kể cả khi cùng tài khoản đó kiêm Host/Secretary gửi yêu cầu
  const canActAsManager =
    isManagerStep &&
    (isWorkspaceManager !== undefined ? isWorkspaceManager : true);
  const hideActions = readOnly || isFinalStatus;
  const hideStatusActions = hideActions || (!canActAsHost && !canActAsManager);

  const handleCopyId = () => {
    if (revision.id) {
      navigator.clipboard.writeText(revision.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleQuickStatusChange = (newStatus: RequestRevisionStatus) => {
    setPendingActionStatus(newStatus);
    updateMutation.mutate(
      {
        id: revision.id,
        data: { status: newStatus, meetingInformationId: revision.meetingInformationId },
      },
      {
        onSuccess: () => {
          if (newStatus === "yes") {
            onApproved?.();
          }
        },
        onSettled: () => {
          setPendingActionStatus(null);
        },
      }
    );
  };

  const meeting = revision.meetingInformation;
  const manager = revision.reviewer || revision.manager;
  const secretary = revision.sender || revision.secretary;
  const cleanContent = (revision.content || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();
  const isAdminApprovalRequest =
    Boolean(onAdminDecision) ||
    isCurrentUserAdmin ||
    /system admin/i.test(cleanContent) ||
    /thêm thành viên.*workspace khác/i.test(cleanContent);
  const isHostToManagerRequest =
    !isAdminApprovalRequest &&
    (isManagerStep ||
      normStatus === "yes" ||
      normStatus === "no" ||
      /\bhost\b.*(kiểm tra|xác nhận|mana)/i.test(cleanContent));

  const createdAtStr = revision.createdAt
    ? new Date(revision.createdAt).toLocaleString(isEnglish ? "en-GB" : "vi-VN")
    : null;
  const updatedAtStr = revision.updatedAt
    ? new Date(revision.updatedAt).toLocaleString(isEnglish ? "en-GB" : "vi-VN")
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border shadow-xl">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4 pr-8">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText className="size-5 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  {isAdminApprovalRequest
                    ? tr("Chi tiết yêu cầu xét duyệt", "Approval Request Details")
                    : isHostToManagerRequest
                    ? tr(
                        "Chi tiết yêu cầu xác nhận biên bản",
                        "Minutes Confirmation Request Details"
                      )
                    : tr("Chi tiết yêu cầu chỉnh sửa", "Revision Request Details")}
                </DialogTitle>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground font-mono">
                  <span>ID: {revision.id ? String(revision.id).slice(0, 10) : "-"}...</span>
                  <button
                    onClick={handleCopyId}
                    className="hover:text-foreground inline-flex items-center"
                    title={tr("Sao chép ID", "Copy ID")}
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
              <span>{tr("Biên bản cuộc họp liên kết", "Linked Meeting")}</span>
            </div>
            <p className="font-semibold text-foreground text-sm">
              {meeting?.title || `${tr("Cuộc họp ID:", "Meeting ID:")} ${revision.meetingInformationId}`}
            </p>
            {meeting?.scheduledStart && (
              <p className="text-[11px] text-muted-foreground">
                {tr("Thời gian họp:", "Meeting time:")}{" "}
                {new Date(meeting.scheduledStart).toLocaleString(isEnglish ? "en-GB" : "vi-VN")}
              </p>
            )}
          </div>

          {/* Members Responsible */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-background border border-border space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                <User className="size-3 text-blue-500" />
                <span>
                  {tr("Người gửi yêu cầu", "Submitted by")}
                </span>
              </span>
              <p className="font-semibold text-foreground truncate">
                {(secretary as { fullName?: string; email?: string } | undefined)?.fullName ||
                  (secretary as { fullName?: string; email?: string } | undefined)?.email ||
                  tr("Người gửi", "Sender")}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-background border border-border space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1">
                <Shield className="size-3 text-amber-500" />
                <span>
                  {tr("Người xử lý", "Handled by")}
                </span>
              </span>
              <p className="font-semibold text-foreground truncate">
                {(manager as { fullName?: string; email?: string } | undefined)?.fullName ||
                  (manager as { fullName?: string; email?: string } | undefined)?.email ||
                  (isAdminApprovalRequest
                    ? "System Admin"
                    : tr("Người xử lý", "Handler"))}
              </p>
            </div>
          </div>

          {/* Content Description */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isAdminApprovalRequest
                ? tr("Nội dung yêu cầu xét duyệt:", "Approval Request Details:")
                : isHostToManagerRequest
                ? tr("Nội dung yêu cầu xác nhận:", "Confirmation Request Details:")
                : tr("Chỉ dẫn nội dung cần chỉnh sửa:", "Revision Instructions:")}
            </span>
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border text-foreground leading-relaxed whitespace-pre-wrap">
              {cleanContent || (
                <span className="italic text-muted-foreground">
                  {tr("(Không có nội dung đính kèm)", "(No content attached)")}
                </span>
              )}
            </div>
          </div>

          {/* Recipient Emails */}
          {Array.isArray(revision.emails) && revision.emails.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Mail className="size-3.5 text-primary" />
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  {tr("Email nhận biên bản", "Recipient Emails")} ({revision.emails.length})
                </span>
              </div>
              <div className="p-3 rounded-xl bg-muted/30 border border-border flex flex-wrap gap-1.5">
                {revision.emails.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background border border-border/80 text-[11px] font-medium text-foreground"
                  >
                    {email}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Timestamps */}
          {(createdAtStr || updatedAtStr) && (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1 pt-1">
              {createdAtStr && (
                <span className="flex items-center gap-1">
                  <Clock className="size-3" />
                  {tr("Tạo:", "Created:")} {createdAtStr}
                </span>
              )}
              {updatedAtStr && <span>{tr("Cập nhật:", "Updated:")} {updatedAtStr}</span>}
            </div>
          )}

          {/* Quick Status Workflow Action Buttons */}
          {!hideStatusActions && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-primary/5 via-muted/50 to-muted/30 border border-primary/20 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Zap className="size-3.5" />
                </div>
                <span className="text-xs font-bold text-foreground">
                  {tr("Đổi nhanh tiến độ:", "Quick status update:")}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {(() => {
                  // Nếu Host kiêm WS Manager duyệt request từ Thư ký ở bước Host -> gửi thẳng status "yes"
                  const isHostAndWsManager = canActAsHost && isWorkspaceManager === true;
                  const targetAcceptStatus: RequestRevisionStatus =
                    isManagerStep || isHostAndWsManager ? "yes" : "ok";
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        !isCompletedStatus && handleQuickStatusChange(targetAcceptStatus)
                      }
                      disabled={updateMutation.isPending}
                      className={`inline-flex items-center justify-center gap-1.5 h-8.5 px-3.5 rounded-xl text-xs font-bold border transition-all duration-200 ${
                        isCompletedStatus
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25 ring-2 ring-emerald-500/30 cursor-default"
                          : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 hover:shadow-md hover:shadow-emerald-600/20 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 cursor-pointer"
                      }`}
                    >
                      {updateMutation.isPending &&
                      pendingActionStatus === targetAcceptStatus ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="size-3.5" />
                      )}
                      <span>
                        {targetAcceptStatus === "yes"
                          ? tr("Hoàn thành", "Complete")
                          : tr("Chấp nhận", "Accept")}
                      </span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => !isRejectedStatus && setIsRejectModalOpen(true)}
                  disabled={updateMutation.isPending}
                  className={`inline-flex items-center justify-center gap-1.5 h-8.5 px-3.5 rounded-xl text-xs font-bold border transition-all duration-200 ${
                    isRejectedStatus
                      ? "bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/25 ring-2 ring-rose-500/30 cursor-default"
                      : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700 hover:bg-rose-600 hover:text-white hover:border-rose-600 hover:shadow-md hover:shadow-rose-600/20 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 cursor-pointer"
                  }`}
                >
                  {updateMutation.isPending && pendingActionStatus === "no" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <XCircle className="size-3.5" />
                  )}
                  <span>{tr("Từ chối", "Reject")}</span>
                </button>
              </div>
            </div>
          )}

          {revision.status === "yes" && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs animate-in fade-in">
              <MailCheck className="size-4 shrink-0 text-emerald-600" />
              <span>
                {tr(
                  "Biên bản đã được tự động phê duyệt. Tệp PDF đã được tạo và gửi về email, vui lòng kiểm tra hộp thư của bạn!",
                  "Minutes have been automatically approved. The PDF has been generated and sent to your email!"
                )}
              </span>
            </div>
          )}
        </div>

        <DialogFooter
          className={`flex items-center gap-2 pt-2 ${
            !(onAdminDecision && !isFinalStatus)
              ? "justify-end sm:justify-end"
              : "justify-between sm:justify-between"
          }`}
        >
          {onAdminDecision && !isFinalStatus ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={Boolean(adminPendingStatus)}
                onClick={() => onAdminDecision("approved")}
                className="h-8.5 px-3.5 rounded-xl text-xs font-semibold text-emerald-600 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500 hover:text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed gap-1.5"
              >
                {adminPendingStatus === "approved" ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-3.5" />
                )}
                <span>{tr("Phê duyệt", "Approve")}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={Boolean(adminPendingStatus)}
                onClick={() => onAdminDecision("rejected")}
                className="h-8.5 px-3.5 rounded-xl text-xs font-semibold text-rose-600 border-rose-500/30 bg-rose-500/10 hover:bg-rose-500 hover:text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed gap-1.5"
              >
                {adminPendingStatus === "rejected" ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <XCircle className="size-3.5" />
                )}
                <span>{tr("Từ chối", "Reject")}</span>
              </Button>
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 text-xs"
            >
              {tr("Đóng", "Close")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>

      <EditRevisionModal
        revision={revision}
        open={isRejectModalOpen}
        onOpenChange={setIsRejectModalOpen}
        mode="reject"
        onSuccess={() => {
          setIsRejectModalOpen(false);
        }}
      />
    </Dialog>
  );
}
