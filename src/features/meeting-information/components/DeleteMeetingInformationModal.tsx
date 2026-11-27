import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";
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
  const deleteMutation = useDeleteMeetingInformation({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  if (!meeting) return null;

  const isCurrentlyActive = meeting.status === "active";

  const handleConfirm = () => {
    deleteMutation.mutate(meeting.id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <AlertTriangle className="size-4" />
            </div>
            {isCurrentlyActive ? tr("Tạm ngưng Cuộc họp", "Suspend Meeting") : tr("Khôi phục Cuộc họp", "Restore Meeting")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isCurrentlyActive ? (
              <>
                {tr("Bạn có chắc chắn muốn chuyển trạng thái cuộc họp", "Are you sure you want to change the status of meeting")}{" "}
                <span className="font-semibold text-foreground">
                  "{meeting.title}"
                </span>{" "}
                {tr("sang", "to")} <span className="text-amber-600 font-semibold">{tr("Tạm ngưng (inactive)", "Suspended (inactive)")}</span>?
              </>
            ) : (
              <>
                {tr("Kích hoạt lại cuộc họp", "Reactivate meeting")}{" "}
                <span className="font-semibold text-foreground">
                  "{meeting.title}"
                </span>{" "}
                {tr("sang trạng thái", "to status")} <span className="text-emerald-600 font-semibold">{tr("Hoạt động (active)", "Active")}</span>?
              </>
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
            className="h-9 text-xs rounded-xl"
          >
            {tr("Hủy bỏ", "Cancel")}
          </Button>
          <Button
            type="button"
            variant={isCurrentlyActive ? "destructive" : "default"}
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={handleConfirm}
            className="h-9 text-xs rounded-xl font-semibold"
          >
            {deleteMutation.isPending && (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            )}
            {isCurrentlyActive ? tr("Xác nhận tạm ngưng", "Confirm Suspend") : tr("Kích hoạt lại", "Reactivate")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
