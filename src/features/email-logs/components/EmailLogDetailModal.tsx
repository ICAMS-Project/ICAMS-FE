import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import {
  Calendar,
  FileText,
  Loader2,
  Mail,
  Users,
} from "lucide-react";
import { useEmailLogDetail } from "../hooks";
import type { EmailLog } from "../types";
import { useTranslation } from "@/shared/i18n";

interface EmailLogDetailModalProps {
  logId: string | null;
  initialLog?: EmailLog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EmailLogDetailModal({
  logId,
  initialLog,
  open,
  onOpenChange,
}: EmailLogDetailModalProps) {
  const { tr, isEnglish } = useTranslation();
  const { data: fetchedLog, isLoading } = useEmailLogDetail(open ? logId : null);

  const log = fetchedLog || initialLog;
  const statusVal = (log?.sendStatus || "").trim().toLowerCase();
  const isSuccess = statusVal === "success";
  const isFailed = statusVal === "failed" || statusVal === "error";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-lg">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Mail className="size-4" />
            </div>
            <div>
              <div>{tr("Chi tiết Nhật ký Email", "Email Log Details")}</div>
              <DialogDescription className="text-xs font-normal mt-0.5">
                {tr(
                  "Thông tin người nhận, trạng thái gửi và biên bản đính kèm.",
                  "Recipient, delivery status, and linked meeting minutes."
                )}
              </DialogDescription>
            </div>
          </DialogTitle>
        </DialogHeader>

        {isLoading && !log ? (
          <div className="flex items-center justify-center py-10 text-xs text-muted-foreground gap-2">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>{tr("Đang tải chi tiết...", "Loading details...")}</span>
          </div>
        ) : log ? (
          <div className="space-y-4 pt-1">
            {/* Core metadata */}
            <div className="rounded-2xl border border-border bg-muted/25 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {tr("Email người nhận", "Receiver Email")}
                  </p>
                  <p className="text-xs font-semibold text-foreground font-mono mt-0.5 break-all">
                    {log.receiverEmail || tr("Không có dữ liệu", "Not provided")}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {tr("Trạng thái gửi", "Send Status")}
                  </p>
                  <div className="mt-1">
                    <Badge
                      variant="secondary"
                      className={`text-[11px] font-semibold rounded-full px-2.5 py-0.5 border ${
                        isSuccess
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                          : isFailed
                          ? "bg-destructive/10 text-destructive border-destructive/25"
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {isSuccess
                        ? tr("Thành công", "Success")
                        : isFailed
                        ? tr("Thất bại", "Failed")
                        : log.sendStatus || tr("Chưa xác định", "Unknown")}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-border/60 flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="size-3.5 shrink-0" />
                <span>{tr("Thời gian gửi:", "Sent at:")}</span>
                <span className="font-mono text-foreground font-medium">
                  {log.sentAt
                    ? new Date(log.sentAt).toLocaleString(
                        isEnglish ? "en-GB" : "vi-VN"
                      )
                    : "—"}
                </span>
              </div>
            </div>

            {/* Linked Meeting Minutes */}
            <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <FileText className="size-4 text-primary" />
                  <span>{tr("Biên bản cuộc họp đính kèm", "Linked Meeting Minutes")}</span>
                </div>
                {log.meetingMinutes?.version !== undefined && (
                  <Badge variant="outline" className="text-[10px] font-mono">
                    v{log.meetingMinutes.version}
                  </Badge>
                )}
              </div>

              {log.meetingMinutes ? (
                <div className="space-y-2.5 text-xs">
                  <div>
                    <p className="font-bold text-sm text-foreground">
                      {log.meetingMinutes.title || tr("Không có tiêu đề", "Untitled")}
                    </p>
                  </div>

                  {log.meetingMinutes.participants && (
                    <div className="flex items-start gap-2 text-muted-foreground bg-muted/30 rounded-xl p-2.5">
                      <Users className="size-3.5 shrink-0 mt-0.5 text-primary" />
                      <span>{log.meetingMinutes.participants}</span>
                    </div>
                  )}

                  {log.meetingMinutes.summary && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {tr("Tóm tắt", "Summary")}
                      </p>
                      <p className="text-xs text-foreground/90 leading-relaxed bg-muted/20 rounded-xl p-3 border border-border/60">
                        {log.meetingMinutes.summary}
                      </p>
                    </div>
                  )}

                  {log.meetingMinutes.conclusions && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {tr("Kết luận", "Conclusions")}
                      </p>
                      <p className="text-xs text-foreground/90 leading-relaxed bg-muted/20 rounded-xl p-3 border border-border/60 whitespace-pre-line">
                        {log.meetingMinutes.conclusions}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  {tr(
                    "Bản ghi log này không gắn với biên bản cuộc họp nào (meetingMinutes: null).",
                    "No meeting minutes attached to this email log."
                  )}
                </p>
              )}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
