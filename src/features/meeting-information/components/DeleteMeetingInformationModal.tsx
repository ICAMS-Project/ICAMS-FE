import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useDeleteMeetingInformation } from "../hooks";
import { useTranslation } from "@/shared/i18n";
import type { MeetingInformation } from "../types";

interface DeleteMeetingInformationModalProps {
  meeting: MeetingInformation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteMeetingInformationModal({
  meeting,
  open,
  onOpenChange,
}: DeleteMeetingInformationModalProps) {
  const { tr } = useTranslation();
  const [showTitleConfirm, setShowTitleConfirm] = useState(false);
  const [confirmTitleInput, setConfirmTitleInput] = useState("");

  const resetAndClose = () => {
    setShowTitleConfirm(false);
    setConfirmTitleInput("");
    onOpenChange(false);
  };

  const isCurrentlyActive = meeting?.status === "active";

  const deleteMutation = useDeleteMeetingInformation({
    successMessage: isCurrentlyActive
      ? tr("Đã xóa thành công!", "Deleted successfully!")
      : tr("Khôi phục cuộc họp thành công!", "Meeting restored successfully!"),
    onSuccess: () => {
      resetAndClose();
    },
  });

  if (!meeting) return null;

  const targetTitle = (meeting.title || "").trim();
  const isTitleMatched =
    targetTitle.length > 0 && confirmTitleInput.trim() === targetTitle;

  const handleConfirm = () => {
    deleteMutation.mutate(meeting.id);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !deleteMutation.isPending) {
      resetAndClose();
    } else if (nextOpen) {
      setShowTitleConfirm(false);
      setConfirmTitleInput("");
      onOpenChange(true);
    }
  };

  // Trường hợp cuộc họp đang tạm ngưng/đã xóa: giữ flow khôi phục 1 bước với màu xanh đậm
  if (!isCurrentlyActive) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md border-emerald-500/40">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
              <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                <AlertTriangle className="size-4" />
              </div>
              <span>{tr("Khôi phục Cuộc họp", "Restore Meeting")}</span>
            </DialogTitle>
            <DialogDescription className="text-xs pt-1 leading-relaxed">
              {tr("Kích hoạt lại cuộc họp", "Reactivate meeting")}{" "}
              <span className="font-bold text-foreground">"{meeting.title}"</span>{" "}
              {tr("sang trạng thái", "to status")}{" "}
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                {tr("Hoạt động (active)", "Active")}
              </span>
              ?
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={resetAndClose}
              className="h-9 text-xs rounded-xl font-semibold"
            >
              {tr("Hủy bỏ", "Cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={handleConfirm}
              className="h-9 text-xs rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              {deleteMutation.isPending && (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              )}
              {tr("Kích hoạt lại", "Reactivate")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!showTitleConfirm ? (
        /* Bước 1: Cảnh báo xóa cuộc họp */
        <DialogContent className="sm:max-w-md border-red-500/40">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-lg font-bold text-red-600 dark:text-red-400">
              <div className="flex size-9 items-center justify-center rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 shrink-0">
                <AlertTriangle className="size-5" />
              </div>
              <span>{tr("Xóa Cuộc họp", "Delete Meeting")}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1 leading-relaxed">
              {tr("Bạn có chắc chắn muốn xóa cuộc họp", "Are you sure you want to delete the meeting")}{" "}
              <span className="font-bold text-foreground">"{meeting.title}"</span>?
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-700 dark:text-red-300 space-y-1.5 leading-relaxed">
            <p className="font-bold">
              {tr(
                "Cảnh báo: Thao tác này sẽ xóa cuộc họp khỏi danh sách hoạt động!",
                "Warning: This action will remove the meeting from the active list!"
              )}
            </p>
            <p className="text-foreground/90">
              {tr(
                "Các thành viên sẽ không thể truy cập cuộc họp này nữa và dữ liệu bản ghi âm / biên bản liên quan sẽ bị ảnh hưởng.",
                "Participants will no longer be able to access this meeting and related audio recordings / minutes will be affected."
              )}
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={resetAndClose}
              className="h-9 text-xs rounded-xl font-semibold"
            >
              {tr("Hủy bỏ", "Cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => {
                setConfirmTitleInput("");
                setShowTitleConfirm(true);
              }}
              className="h-9 text-xs rounded-xl font-bold bg-red-600 hover:bg-red-700 text-white shadow-sm"
            >
              {tr("Tôi hiểu, vẫn xóa", "I Understand, Delete")}
            </Button>
          </div>
        </DialogContent>
      ) : (
        /* Bước 2: Nhập chính xác tên cuộc họp để xác nhận xóa */
        <DialogContent className="sm:max-w-md border-red-500/40">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-base font-bold text-red-600 dark:text-red-400">
              <div className="flex size-9 items-center justify-center rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 shrink-0">
                <Trash2 className="size-4" />
              </div>
              <span>
                {tr(
                  "Xác nhận lần cuối: Nhập tên cuộc họp",
                  "Final Confirmation: Enter Meeting Title"
                )}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1 leading-relaxed">
              {tr(
                "Để xác nhận xóa cuộc họp này, vui lòng nhập chính xác tên cuộc họp bên dưới:",
                "To confirm deleting this meeting, please type the exact meeting title below:"
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5">
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs font-bold text-foreground select-all">
              {targetTitle}
            </div>
            <input
              type="text"
              value={confirmTitleInput}
              disabled={deleteMutation.isPending}
              onChange={(e) => setConfirmTitleInput(e.target.value)}
              placeholder={targetTitle}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs font-medium outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
            />
            {confirmTitleInput.trim().length > 0 && !isTitleMatched && (
              <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                {tr(
                  "Tên cuộc họp chưa khớp chính xác.",
                  "Meeting title does not match."
                )}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={resetAndClose}
              className="h-9 text-xs rounded-xl font-semibold"
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={deleteMutation.isPending || !isTitleMatched}
              onClick={handleConfirm}
              className="h-9 text-xs rounded-xl font-bold bg-red-600 hover:bg-red-700 text-white shadow-sm disabled:opacity-50"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang xóa...", "Deleting...")}
                </>
              ) : (
                tr("Xác nhận xóa", "Confirm Delete")
              )}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
