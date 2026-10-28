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
            Xóa người dùng khỏi Workspace
          </DialogTitle>
          <DialogDescription className="text-xs pt-1">
            Bạn có chắc chắn muốn xóa thành viên{" "}
            <span className="font-semibold text-foreground">
              "{user.displayName}"
            </span>
            {user.email ? ` (${user.email})` : ""} khỏi không gian làm việc này không?
            Người dùng sẽ mất quyền truy cập vào các phiên họp và tài liệu thuộc Workspace.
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
            Hủy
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
                Đang xóa...
              </>
            ) : (
              "Xác nhận xóa"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
