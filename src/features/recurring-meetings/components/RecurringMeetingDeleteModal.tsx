import { AlertTriangle, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { useDeleteRecurringMeeting } from "../hooks";
import type { RecurringMeeting } from "../types";

interface RecurringMeetingDeleteModalProps {
  schedule: RecurringMeeting | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RecurringMeetingDeleteModal({
  schedule,
  open,
  onOpenChange,
}: RecurringMeetingDeleteModalProps) {
  const { tr } = useTranslation();
  const deleteMutation = useDeleteRecurringMeeting({
    onSuccess: () => onOpenChange(false),
  });

  if (!schedule) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
              <AlertTriangle className="size-4" />
            </div>
            {tr("Xóa lịch họp định kỳ", "Delete Recurring Schedule")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {tr(
              "Bạn có chắc chắn muốn xóa lịch họp định kỳ",
              "Are you sure you want to delete recurring schedule"
            )}{" "}
            <span className="font-semibold text-foreground">"{schedule.title}"</span>?{" "}
            {tr(
              "Hành động này sẽ dừng tự động tạo cuộc họp mới theo lịch này.",
              "This will stop automatic meeting creation for this schedule."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => onOpenChange(false)}
            className="h-9 text-xs rounded-xl cursor-pointer"
          >
            {tr("Hủy bỏ", "Cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(schedule.id)}
            className="h-9 text-xs rounded-xl font-semibold cursor-pointer"
          >
            {deleteMutation.isPending && (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            )}
            {tr("Xác nhận xóa", "Confirm Delete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
