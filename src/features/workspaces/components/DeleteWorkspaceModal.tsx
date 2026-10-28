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
            {isCurrentlyActive ? "Tạm ngưng Không gian làm việc" : "Kích hoạt lại Không gian làm việc"}
          </DialogTitle>
          <DialogDescription className="text-xs pt-1">
            {isCurrentlyActive ? (
              <>
                Bạn có chắc chắn muốn chuyển trạng thái không gian làm việc{" "}
                <span className="font-semibold text-foreground">
                  "{workspace.name}"
                </span>{" "}
                sang <span className="font-semibold text-destructive">Tạm ngưng (Inactive)</span>?
                Thành viên sẽ tạm thời không thể tạo hoặc tham gia các phiên họp mới.
              </>
            ) : (
              <>
                Bạn có muốn kích hoạt lại không gian làm việc{" "}
                <span className="font-semibold text-foreground">
                  "{workspace.name}"
                </span>{" "}
                sang trạng thái <span className="font-semibold text-emerald-600">Hoạt động (Active)</span>?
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
            Hủy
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
                Đang xử lý...
              </>
            ) : isCurrentlyActive ? (
              "Xác nhận tạm ngưng"
            ) : (
              "Kích hoạt lại"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
