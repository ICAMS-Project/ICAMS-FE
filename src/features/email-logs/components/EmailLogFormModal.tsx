import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { FileText, Loader2, Mail, Send } from "lucide-react";
import { useCreateEmailLog, useUpdateEmailLog } from "../hooks";
import type { EmailLog } from "../types";
import { useTranslation } from "@/shared/i18n";

interface EmailLogFormModalProps {
  editingLog: EmailLog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EmailLogFormModal({
  editingLog,
  open,
  onOpenChange,
}: EmailLogFormModalProps) {
  const { tr } = useTranslation();
  const isEdit = Boolean(editingLog);

  const [receiverEmail, setReceiverEmail] = useState(
    editingLog?.receiverEmail || ""
  );
  const [sendStatus, setSendStatus] = useState(
    editingLog?.sendStatus || "success"
  );
  const [meetingMinutesId, setMeetingMinutesId] = useState(
    editingLog?.meetingMinutes?.id || editingLog?.meetingMinutesId || ""
  );

  const createMutation = useCreateEmailLog();
  const updateMutation = useUpdateEmailLog();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiverEmail.trim() || !meetingMinutesId.trim()) return;

    if (isEdit && editingLog) {
      await updateMutation.mutateAsync({
        id: editingLog.id,
        data: {
          receiverEmail: receiverEmail.trim(),
          sendStatus: sendStatus.trim() || "success",
          meetingMinutesId: meetingMinutesId.trim(),
        },
      });
    } else {
      await createMutation.mutateAsync({
        receiverEmail: receiverEmail.trim(),
        sendStatus: sendStatus.trim() || "success",
        meetingMinutesId: meetingMinutesId.trim(),
      });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-lg">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Mail className="size-4" />
            </div>
            <div>
              <div>
                {isEdit
                  ? tr("Cập nhật Nhật ký Email", "Update Email Log")
                  : tr("Tạo Nhật ký Email mới", "Create Email Log")}
              </div>
              <DialogDescription className="text-xs font-normal mt-0.5">
                {isEdit
                  ? tr(
                      "Cập nhật thông tin người nhận hoặc trạng thái gửi.",
                      "Update recipient email or delivery status."
                    )
                  : tr(
                      "Ghi nhận thủ công một bản ghi lịch sử gửi email.",
                      "Create a new email delivery log entry."
                    )}
              </DialogDescription>
            </div>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Email người nhận", "Receiver Email")}{" "}
              <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="email"
                required
                disabled={isPending}
                value={receiverEmail}
                onChange={(e) => setReceiverEmail(e.target.value)}
                placeholder="user@example.com"
                className="h-10 w-full rounded-xl border border-input bg-muted/30 pl-9 pr-3 text-xs font-mono outline-none focus:border-primary focus:bg-background"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Trạng thái gửi", "Send Status")}
            </label>
            <div className="relative">
              <Send className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <select
                disabled={isPending}
                value={sendStatus}
                onChange={(e) => setSendStatus(e.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-xs outline-none focus:border-primary"
              >
                <option value="success">{tr("Thành công (success)", "Success")}</option>
                <option value="failed">{tr("Thất bại (failed)", "Failed")}</option>
                <option value="pending">{tr("Đang chờ (pending)", "Pending")}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {tr("Mã biên bản (Meeting Minutes ID)", "Meeting Minutes ID")}{" "}
              <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                required
                disabled={isPending}
                value={meetingMinutesId}
                onChange={(e) => setMeetingMinutesId(e.target.value)}
                placeholder="b8b7b213-b4d1-4dff-9545-0204089ff105"
                className="h-10 w-full rounded-xl border border-input bg-muted/30 pl-9 pr-3 text-xs font-mono outline-none focus:border-primary focus:bg-background"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang lưu...", "Saving...")}
                </>
              ) : isEdit ? (
                tr("Lưu thay đổi", "Save Changes")
              ) : (
                tr("Tạo log", "Create Log")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
