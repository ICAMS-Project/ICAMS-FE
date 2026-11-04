import { Lock, Unlock, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { LockUserModalProps } from "../types";
import { useTranslation } from "@/shared/i18n";

export function LockUserModal({
  user,
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: LockUserModalProps) {
  const { tr } = useTranslation();
  if (!user) return null;

  const isLocked =
    user.isActive?.toLowerCase().trim() === "ban" ||
    user.isActive?.toLowerCase().trim() === "locked";

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen && !isPending) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md sm:rounded-2xl p-6 pt-8 text-center animate-in zoom-in-95 duration-200">
        <div
          className={cn(
            "mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full",
            !isLocked
              ? "bg-destructive/10 text-destructive border border-destructive/20"
              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
          )}
        >
          {isLocked ? <Unlock className="size-7" /> : <Lock className="size-7" />}
        </div>

        <DialogHeader>
          <DialogTitle className="text-lg font-bold tracking-tight text-center">
            {isLocked
              ? tr("Mở khóa / Kích hoạt tài khoản", "Unlock / Activate Account")
              : tr("Khóa tài khoản người dùng", "Lock User Account")}
          </DialogTitle>
          <DialogDescription className="mt-2 text-xs text-muted-foreground text-center space-y-2">
            <span>
              {!isLocked ? (
                <>
                  {tr("Bạn có chắc chắn muốn khóa tài khoản", "Are you sure you want to lock account")}{" "}
                  <strong className="text-foreground">{user.fullName}</strong> (
                  <span className="font-mono">{user.email}</span>)?
                  <br />
                  {tr(
                    "Người dùng này sẽ không thể đăng nhập vào hệ thống cho tới khi được kích hoạt lại.",
                    "This user will not be able to log into the system until reactivated."
                  )}
                </>
              ) : (
                <>
                  {tr("Bạn có chắc chắn muốn kích hoạt lại tài khoản", "Are you sure you want to reactivate account")}{" "}
                  <strong className="text-foreground">{user.fullName}</strong> (
                  <span className="font-mono">{user.email}</span>)?
                  <br />
                  {tr(
                    "Người dùng sẽ có thể đăng nhập và tiếp tục sử dụng hệ thống.",
                    "The user will be able to log in and continue using the system."
                  )}
                </>
              )}
            </span>
          </DialogDescription>
        </DialogHeader>

        {!isLocked && (
          <div className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-left flex items-start gap-2.5">
            <AlertTriangle className="size-4 text-destructive shrink-0 mt-0.5" />
            <p className="text-[11px] text-destructive leading-relaxed">
              {tr(
                "Các phiên làm việc hiện tại của người dùng có thể bị chấm dứt sau khi tài khoản bị khóa.",
                "Active sessions of this user may be terminated after the account is locked."
              )}
            </p>
          </div>
        )}

        <DialogFooter className="mt-6 flex flex-col sm:flex-row gap-2 sm:justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl px-5 sm:order-1 text-xs"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            {tr("Hủy", "Cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={!isLocked ? "destructive" : "default"}
            className="rounded-xl px-6 shadow-sm sm:order-2 text-xs"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 size-3.5 animate-spin" />
                {tr("Đang xử lý...", "Processing...")}
              </>
            ) : !isLocked ? (
              tr("Xác nhận khóa", "Confirm Lock")
            ) : (
              tr("Xác nhận kích hoạt", "Confirm Activate")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
