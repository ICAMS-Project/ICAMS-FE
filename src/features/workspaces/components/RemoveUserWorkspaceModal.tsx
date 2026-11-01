import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { UserMinus, Loader2 } from "lucide-react";
import { useRemoveUserFromWorkspace } from "../hooks";
import { useTranslation } from "@/shared/i18n";

interface RemoveUserWorkspaceModalProps {
  workspaceId: string;
  user: {
    userId: string;
    displayName: string;
    email?: string;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RemoveUserWorkspaceModal({
  workspaceId,
  user,
  open,
  onOpenChange,
}: RemoveUserWorkspaceModalProps) {
  const { tr } = useTranslation();
  const removeMutation = useRemoveUserFromWorkspace({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  if (!user) return null;

  const handleConfirm = () => {
    removeMutation.mutate({
      workspaceId,
      userId: user.userId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
              <UserMinus className="size-4" />
            </div>
            {tr("Xóa người dùng khỏi Workspace", "Remove User from Workspace")}
          </DialogTitle>
          <DialogDescription className="text-xs pt-1">
            {tr("Bạn có chắc chắn muốn xóa thành viên", "Are you sure you want to remove member")}{" "}
            <span className="font-semibold text-foreground">
              "{user.displayName}"
            </span>
            {user.email ? ` (${user.email})` : ""}{" "}
            {tr(
              "khỏi không gian làm việc này không? Người dùng sẽ mất quyền truy cập vào các phiên họp và tài liệu thuộc Workspace.",
              "from this workspace? The user will lose access to meetings and documents in this Workspace."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={removeMutation.isPending}
          >
            {tr("Hủy", "Cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={removeMutation.isPending}
            onClick={handleConfirm}
          >
            {removeMutation.isPending ? (
              <>
                <Loader2 className="mr-2 size-3.5 animate-spin" />
                {tr("Đang xóa...", "Removing...")}
              </>
            ) : (
              tr("Xác nhận xóa", "Confirm Remove")
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
