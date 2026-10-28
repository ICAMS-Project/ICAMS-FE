import { useState, useEffect } from "react";
import {
  FileEdit,
  Loader2,
  AlertCircle,
  Save,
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
import type { RequestRevision, RequestRevisionStatus } from "../types";

export interface EditRevisionModalProps {
  revision: RequestRevision | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (updated: RequestRevision) => void;
}

export function EditRevisionModal({
  revision,
  open,
  onOpenChange,
  onSuccess,
}: EditRevisionModalProps) {
  const [content, setContent] = useState<string>("");
  const [status, setStatus] = useState<RequestRevisionStatus>("pending");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (revision && open) {
      setContent(revision.content || "");
      setStatus(revision.status || "pending");
      setErrorMsg(null);
    }
  }, [revision, open]);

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

    if (!content.trim()) {
      setErrorMsg("Nội dung yêu cầu chỉnh sửa không được để trống.");
      return;
    }

    updateMutation.mutate({
      id: revision.id,
      data: {
        content: content.trim(),
        status,
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border shadow-xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-primary">
            <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <FileEdit className="size-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                Cập nhật yêu cầu chỉnh sửa
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Điều chỉnh trạng thái tiến độ hoặc bổ sung nội dung yêu cầu sửa đổi.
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

          {/* Status Select */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Trạng thái xử lý *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RequestRevisionStatus)}
              className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="pending">Chờ xử lý (Pending)</option>
              <option value="in_progress">Đang xử lý (In Progress)</option>
              <option value="completed">Đã hoàn thành (Completed)</option>
              <option value="approved">Đã phê duyệt (Approved)</option>
              <option value="rejected">Từ chối (Rejected)</option>
            </select>
          </div>

          {/* Revision Content */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Nội dung yêu cầu chỉnh sửa *</span>
              <span className="text-[11px] text-muted-foreground font-normal">
                {content.length}/3000 ký tự
              </span>
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập nội dung yêu cầu..."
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
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={updateMutation.isPending || !content.trim()}
              className="h-9 text-xs gap-1.5 font-semibold"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
