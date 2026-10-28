import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useDeleteMeetingRecord } from "../hooks";
import type { MeetingRecord } from "../types";

interface DeleteMeetingRecordModalProps {
  meeting: MeetingRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteMeetingRecordModal({
  meeting,
  open,
  onOpenChange,
}: DeleteMeetingRecordModalProps) {
  const deleteMutation = useDeleteMeetingRecord({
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
            {isCurrentlyActive ? "Tạm ngưng Cuộc họp" : "Khôi phục Cuộc họp"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isCurrentlyActive ? (
              <>
                Bạn có chắc chắn muốn chuyển trạng thái cuộc họp{" "}
                <span className="font-semibold text-foreground">
                  "{meeting.title}"
                </span>{" "}
                sang <span className="text-amber-600 font-semibold">Tạm ngưng (inactive)</span>?
              </>
            ) : (
              <>
                Kích hoạt lại cuộc họp{" "}
                <span className="font-semibold text-foreground">
                  "{meeting.title}"
                </span>{" "}
                sang trạng thái <span className="text-emerald-600 font-semibold">Hoạt động (active)</span>?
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
            Hủy bỏ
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
            {isCurrentlyActive ? "Xác nhận tạm ngưng" : "Kích hoạt lại"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
