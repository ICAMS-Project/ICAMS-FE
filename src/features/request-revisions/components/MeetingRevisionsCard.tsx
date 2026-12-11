import { useState, useMemo } from "react";
import {
  FileEdit,
  Plus,
  Clock,
  RefreshCw,
  Eye,
  CheckCheck,
  XCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { RevisionStatusBadge } from "./RevisionStatusBadge";
import { CreateRevisionModal } from "./CreateRevisionModal";
import { EditRevisionModal } from "./EditRevisionModal";
import { RevisionDetailModal } from "./RevisionDetailModal";
import { useRequestRevisions, useUpdateRequestRevision } from "../hooks";
import { useAuthStore } from "@/features/auth/store";
import { useTranslation } from "@/shared/i18n";
import type { RequestRevision } from "../types";
import { cn } from "@/lib/utils";

export interface MeetingRevisionsCardProps {
  meetingInformationId: string;
  meetingTitle?: string;
  managers?: Array<{ id: string; fullName?: string; email?: string }>;
  secretaries?: Array<{ id: string; fullName?: string; email?: string }>;
  canCreate?: boolean;
  isHost?: boolean;
  isWorkspaceManager?: boolean;
  onApproved?: () => void;
  className?: string;
}

export function MeetingRevisionsCard({
  meetingInformationId,
  meetingTitle,
  managers,
  secretaries,
  canCreate = true,
  isHost,
  isWorkspaceManager,
  onApproved,
  className,
}: MeetingRevisionsCardProps) {
  const { tr, isEnglish } = useTranslation();
  const currentUserId = useAuthStore((s) => s.userId || s.user?.id);
  const currentUserEmail = useAuthStore((s) => s.user?.email);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRevision, setSelectedRevision] =
    useState<RequestRevision | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editModalMode, setEditModalMode] = useState<"edit" | "reject">("edit");
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    status: "ok" | "yes" | "no";
  } | null>(null);

  const { data: revisions = [], isLoading } = useRequestRevisions({
    meetingInformationId,
  });

  const updateMutation = useUpdateRequestRevision();

  const sortedRevisions = useMemo(() => {
    return revisions
      .filter((r) => {
        const s = (r.status || "").trim().toLowerCase();
        return (
          s === "new" ||
          s === "pending" ||
          s === "in_progress" ||
          s === "ok" ||
          s === "waitting" ||
          s === "waiting" ||
          s === "yes" ||
          s === "approved" ||
          s === "completed" ||
          s === "no" ||
          s === "rejected"
        );
      })
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [revisions]);

  const pendingHostCount = useMemo(() => {
    return sortedRevisions.filter((r) => {
      const s = (r.status || "").trim().toLowerCase();
      return s === "new" || s === "pending";
    }).length;
  }, [sortedRevisions]);

  const pendingManagerCount = useMemo(() => {
    return sortedRevisions.filter((r) => {
      const s = (r.status || "").trim().toLowerCase();
      return s === "ok" || s === "waitting" || s === "waiting";
    }).length;
  }, [sortedRevisions]);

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
              {sortedRevisions.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground border border-border">
                  {sortedRevisions.length}
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {pendingHostCount > 0
                ? tr(
                    `Có ${pendingHostCount} yêu cầu đang chờ Chủ trì chấp nhận`,
                    `${pendingHostCount} request(s) pending Host acceptance`
                  )
                : pendingManagerCount > 0
                ? tr(
                    `Có ${pendingManagerCount} yêu cầu đang chờ Manager hoàn tất`,
                    `${pendingManagerCount} request(s) pending Manager completion`
                  )
                : tr(
                    "Thư ký gửi yêu cầu chỉnh sửa biên bản đến Chủ trì xét duyệt",
                    "Secretary sends minutes revision requests to Host for review"
                  )}
            </p>
          </div>
        </div>

        {canCreate && !(isWorkspaceManager && isHost) && (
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
              "Nếu biên bản AI tóm tắt cần bổ sung thông tin hoặc điều chỉnh quyết định, Thư ký có thể tạo yêu cầu gửi Chủ trì tại đây.",
              "If the AI-summarized minutes need additional details or decision adjustments, the Secretary can create a request for the Host here."
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sortedRevisions.map((rev) => {
            const revMgr = (rev.reviewer || rev.manager) as { fullName?: string; email?: string } | undefined;
            const revSec = (rev.sender || rev.secretary) as { fullName?: string; email?: string } | undefined;
            const managerName =
              revMgr?.fullName ||
              revMgr?.email ||
              tr("Người xử lý", "Handler");
            const secretaryName =
              revSec?.fullName ||
              revSec?.email ||
              tr("Người gửi", "Sender");
            const cleanContent = (rev.content || "")
              .replace(/<!--[\s\S]*?-->/g, "")
              .trim();
            const normStatus = (rev.status || "").trim().toLowerCase();
            const isFinalStatus =
              normStatus === "ok" ||
              normStatus === "approved" ||
              normStatus === "yes" ||
              normStatus === "completed" ||
              normStatus === "no" ||
              normStatus === "rejected";
            const isHostStep =
              normStatus === "new" ||
              normStatus === "pending" ||
              normStatus === "in_progress";
            const isManagerStep =
              normStatus === "waitting" ||
              normStatus === "waiting";
            const senderId = String(
              rev.senderId || rev.secretaryId || rev.sender?.id || rev.secretary?.id || ""
            )
              .trim()
              .toLowerCase();
            const senderEmail = String(rev.sender?.email || rev.secretary?.email || "")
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
            const hideDecisionButtons =
              isFinalStatus || (!canActAsHost && !canActAsManager);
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
                      {tr("Người gửi:", "Sender:")} <strong className="text-foreground">{secretaryName}</strong> • {tr("Người xử lý:", "Handler:")} <strong className="text-foreground">{managerName}</strong>
                    </span>
                  </div>

                  {dateStr && (
                    <span className="text-[10px] text-muted-foreground shrink-0 flex items-center gap-1 font-mono">
                      <Clock className="size-2.5" />
                      {dateStr}
                    </span>
                  )}
                </div>

                {cleanContent && (
                  <p className="text-foreground text-xs leading-relaxed whitespace-pre-wrap line-clamp-2">
                    {cleanContent}
                  </p>
                )}

                {/* Actions bottom bar */}
                <div
                  className={cn(
                    "flex items-center pt-1 border-t border-border/40 text-[11px]",
                    hideDecisionButtons ? "justify-end" : "justify-between"
                  )}
                >
                  {!hideDecisionButtons && (() => {
                    // Nếu Host kiêm WS Manager duyệt request từ Thư ký ở bước Host -> gửi thẳng status "yes"
                    const isHostAndWsManager = canActAsHost && isWorkspaceManager === true;
                    const targetAcceptStatus: "ok" | "yes" =
                      isManagerStep || isHostAndWsManager ? "yes" : "ok";
                    const isRowPending =
                      updateMutation.isPending && pendingAction?.id === rev.id;
                    const isAcceptingOrCompleting =
                      isRowPending && pendingAction?.status === targetAcceptStatus;
                    const isRejecting = isRowPending && pendingAction?.status === "no";

                    return (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (isRowPending) return;
                            setPendingAction({ id: rev.id, status: targetAcceptStatus });
                            updateMutation.mutate(
                              {
                                id: rev.id,
                                data: {
                                  status: targetAcceptStatus,
                                  meetingInformationId: rev.meetingInformationId,
                                },
                              },
                              {
                                onSuccess: () => {
                                  if (targetAcceptStatus === "yes") {
                                    onApproved?.();
                                  }
                                },
                                onSettled: () => {
                                  setPendingAction(null);
                                },
                              }
                            );
                          }}
                          disabled={isRowPending || updateMutation.isPending}
                          className={cn(
                            "px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all",
                            isAcceptingOrCompleting
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-xs cursor-wait"
                              : isRejecting
                              ? "bg-muted/40 text-muted-foreground border-border/60 opacity-45 cursor-not-allowed"
                              : "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          )}
                        >
                          {isAcceptingOrCompleting ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <CheckCheck className="size-3" />
                          )}
                          <span>
                            {isAcceptingOrCompleting
                              ? targetAcceptStatus === "yes"
                                ? tr("Đang xử lý...", "Completing...")
                                : tr("Đang chấp nhận...", "Accepting...")
                              : targetAcceptStatus === "yes"
                              ? tr("Hoàn thành", "Complete")
                              : tr("Chấp nhận", "Accept")}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isRowPending) return;
                            setSelectedRevision(rev);
                            setEditModalMode("reject");
                            setIsEditOpen(true);
                          }}
                          disabled={isRowPending || updateMutation.isPending}
                          className={cn(
                            "px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all",
                            isRejecting
                              ? "bg-rose-600 text-white border-rose-600 shadow-xs cursor-wait"
                              : isAcceptingOrCompleting
                              ? "bg-muted/40 text-muted-foreground border-border/60 opacity-45 cursor-not-allowed"
                              : "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70 hover:bg-rose-600 hover:text-white hover:border-rose-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          )}
                        >
                          {isRejecting ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <XCircle className="size-3" />
                          )}
                          <span>
                            {isRejecting
                              ? tr("Đang xử lý...", "Rejecting...")
                              : tr("Từ chối", "Reject")}
                          </span>
                        </button>
                      </div>
                    );
                  })()}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRevision(rev);
                        setIsDetailOpen(true);
                      }}
                      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-[11px] cursor-pointer"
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
        meetingInformationId={meetingInformationId}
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
        isHost={isHost}
        isWorkspaceManager={isWorkspaceManager}
        onApproved={onApproved}
        onEditClick={(rev) => {
          setSelectedRevision(rev);
          setEditModalMode("edit");
          setIsEditOpen(true);
        }}
      />

      <EditRevisionModal
        revision={selectedRevision}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        mode={editModalMode}
        onSuccess={(updated) => {
          if (updated?.status === "yes") {
            onApproved?.();
          }
        }}
      />
    </div>
  );
}
