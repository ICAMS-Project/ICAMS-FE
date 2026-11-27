import { useState } from "react";
import {
  FileEdit,
  Loader2,
  AlertCircle,
  Save,
  XCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { useUpdateRequestRevision } from "../hooks";
import { useTranslation } from "@/shared/i18n";
import type { RequestRevision } from "../types";

export interface EditRevisionModalProps {
  revision: RequestRevision | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (updated: RequestRevision) => void;
  mode?: "edit" | "reject";
}

export function EditRevisionModal({
  revision,
  open,
  onOpenChange,
  onSuccess,
  mode = "edit",
}: EditRevisionModalProps) {
  const isRejectMode = mode === "reject";
  const { tr } = useTranslation();
  const [content, setContent] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [prevRevision, setPrevRevision] = useState<RequestRevision | null>(null);
  const [prevOpen, setPrevOpen] = useState(false);

  if (open && (revision !== prevRevision || !prevOpen)) {
    setPrevRevision(revision);
    setPrevOpen(true);
    if (revision) {
      setContent("");
      setErrorMsg(null);
    }
  } else if (!open && prevOpen) {
    setPrevOpen(false);
  }

  const updateMutation = useUpdateRequestRevision({
    onSuccess: (updated) => {
      onOpenChange(false);
      onSuccess?.(updated);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!revision?.id) return;

    if (isRejectMode && !content.trim()) {
      setErrorMsg(tr("Vui lòng nhập lý do từ chối.", "Please enter a rejection reason."));
      return;
    }

    updateMutation.mutate({
      id: revision.id,
      data: {
        content: content.trim(),
        meetingInformationId: revision.meetingInformationId,
        ...(isRejectMode ? { status: "no" } : {}),
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border shadow-xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-primary">
            <div
              className={`size-9 rounded-xl flex items-center justify-center ${
                isRejectMode ? "bg-rose-500/10" : "bg-primary/10"
              }`}
            >
              {isRejectMode ? (
                <XCircle className="size-5 text-rose-600" />
              ) : (
                <FileEdit className="size-5 text-primary" />
              )}
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                {isRejectMode
                  ? tr("Từ chối yêu cầu chỉnh sửa", "Reject Revision Request")
                  : tr("Cập nhật yêu cầu chỉnh sửa", "Update Revision Request")}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {isRejectMode
                  ? tr(
                      "Nhập lý do từ chối hoặc nội dung phản hồi cho yêu cầu này.",
                      "Enter the rejection reason or feedback for this request."
                    )
                  : tr(
                      "Nhập nội dung mới cho yêu cầu chỉnh sửa biên bản.",
                      "Enter the updated content for this revision request."
                    )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 text-destructive text-xs border border-destructive/20 animate-in fade-in-50">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Revision Content */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>
                {isRejectMode
                  ? tr("Lý do từ chối / Nội dung *", "Rejection Reason / Content *")
                  : tr("Nội dung yêu cầu chỉnh sửa *", "Revision Request Content *")}
              </span>
              <span className="text-[11px] text-muted-foreground font-normal">
                {content.length}/3000 {tr("ký tự", "chars")}
              </span>
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                isRejectMode
                  ? tr("Nhập lý do từ chối...", "Enter rejection reason...")
                  : tr("Nhập nội dung yêu cầu...", "Enter request details...")
              }
              className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-xs shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring leading-relaxed"
            />
          </div>

          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-9 text-xs"
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              variant={isRejectMode ? "destructive" : "default"}
              disabled={updateMutation.isPending}
              className="h-9 text-xs gap-1.5 font-semibold cursor-pointer"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>
                    {isRejectMode
                      ? tr("Đang từ chối...", "Rejecting...")
                      : tr("Đang lưu...", "Saving...")}
                  </span>
                </>
              ) : isRejectMode ? (
                <>
                  <XCircle className="size-3.5" />
                  <span>{tr("Từ chối", "Reject")}</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" />
                  <span>{tr("Lưu thay đổi", "Save Changes")}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
