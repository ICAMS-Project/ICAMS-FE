import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useDeleteWorkspace } from "../hooks";
import type { Workspace } from "../types";
import { useTranslation } from "@/shared/i18n";

interface DeleteWorkspaceModalProps {
  workspace: Workspace | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteWorkspaceModal({
  workspace,
  open,
  onOpenChange,
}: DeleteWorkspaceModalProps) {
  const { tr } = useTranslation();
  const deleteMutation = useDeleteWorkspace({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  if (!workspace) return null;

  const isCurrentlyActive = workspace.isActive === "active";

  const handleConfirm = () => {
    deleteMutation.mutate(workspace.id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
              <AlertTriangle className="size-4" />
            </div>
            {isCurrentlyActive
              ? tr("Tạm ngưng Không gian làm việc", "Pause Workspace")
              : tr("Kích hoạt lại Không gian làm việc", "Reactivate Workspace")}
          </DialogTitle>
          <DialogDescription className="text-xs pt-1">
            {isCurrentlyActive ? (
              <>
                {tr(
                  "Bạn có chắc chắn muốn chuyển trạng thái không gian làm việc",
                  "Are you sure you want to change the status of workspace"
                )}{" "}
                <span className="font-semibold text-foreground">
                  "{workspace.name}"
                </span>{" "}
                {tr("sang", "to")}{" "}
                <span className="font-semibold text-destructive">
                  {tr("Tạm ngưng (Inactive)", "Paused (Inactive)")}
                </span>
                ?{" "}
                {tr(
                  "Thành viên sẽ tạm thời không thể tạo hoặc tham gia các phiên họp mới.",
                  "Members will temporarily be unable to create or join new meeting sessions."
                )}
              </>
            ) : (
              <>
                {tr(
                  "Bạn có muốn kích hoạt lại không gian làm việc",
                  "Do you want to reactivate workspace"
                )}{" "}
                <span className="font-semibold text-foreground">
                  "{workspace.name}"
                </span>{" "}
                {tr("sang trạng thái", "to")}{" "}
                <span className="font-semibold text-emerald-600">
                  {tr("Hoạt động (Active)", "Active")}
                </span>
                ?
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={deleteMutation.isPending}
          >
            {tr("Hủy", "Cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={isCurrentlyActive ? "destructive" : "default"}
            disabled={deleteMutation.isPending}
            onClick={handleConfirm}
          >
            {deleteMutation.isPending ? (
              <>
                <Loader2 className="mr-2 size-3.5 animate-spin" />
                {tr("Đang xử lý...", "Processing...")}
              </>
            ) : isCurrentlyActive ? (
              tr("Xác nhận tạm ngưng", "Confirm Pause")
            ) : (
              tr("Kích hoạt lại", "Reactivate")
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
