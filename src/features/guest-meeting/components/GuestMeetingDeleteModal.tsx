import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import type { GuestMeeting } from "../types";

export interface GuestMeetingDeleteModalProps {
  guest: GuestMeeting | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (guest: GuestMeeting) => void;
  isDeleting?: boolean;
}

export function GuestMeetingDeleteModal({
  guest,
  open,
  onOpenChange,
  onConfirm,
  isDeleting = false,
}: GuestMeetingDeleteModalProps) {
  const { tr } = useTranslation();

  if (!guest) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isDeleting) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md bg-card border-border shadow-xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <AlertTriangle className="size-4.5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                {tr("Xác nhận xóa khách mời", "Confirm Remove Guest")}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {tr(
                  "Khách mời sẽ được gỡ khỏi danh sách cuộc họp này.",
                  "This guest will be removed from the meeting participant list."
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="rounded-xl bg-muted/40 border border-border/70 p-3 text-xs space-y-1">
          <p className="text-muted-foreground">
            {tr("Bạn có chắc chắn muốn xóa khách mời:", "Are you sure you want to remove guest:")}
          </p>
          <p className="font-bold text-foreground text-sm">{guest.name}</p>
          {guest.email && (
            <p className="text-[11px] text-muted-foreground font-mono">
              {guest.email}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
            className="h-9 text-xs rounded-xl"
          >
            {tr("Hủy", "Cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isDeleting}
            onClick={() => onConfirm(guest)}
            className="h-9 text-xs rounded-xl gap-1.5"
          >
            {isDeleting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            <span>{tr("Xóa khách mời", "Remove Guest")}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
