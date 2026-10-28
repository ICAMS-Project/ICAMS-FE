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
import { isSystemAdmin } from "@/shared/utils/role";
import type { ToggleRoleStatusModalProps } from "../types";

export function ToggleRoleStatusModal({
  role,
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: ToggleRoleStatusModalProps) {
  if (!role) return null;

  const isActive = role.isActive === "active";
  const isSystemAdminRole = isSystemAdmin(role?.name);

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
            isActive
              ? "bg-destructive/10 text-destructive border border-destructive/20"
              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
          )}
        >
          {isActive ? <Lock className="size-7" /> : <Unlock className="size-7" />}
        </div>

        <DialogHeader>
          <DialogTitle className="text-lg font-bold tracking-tight text-center">
            {isActive ? "Vô hiệu hóa vai trò" : "Kích hoạt lại vai trò"}
          </DialogTitle>
          <DialogDescription className="mt-2 text-xs text-muted-foreground text-center space-y-2">
            <span>
              {isActive ? (
                <>
                  Bạn có chắc chắn muốn vô hiệu hóa vai trò{" "}
                  <strong className="text-foreground uppercase tracking-wide">
                    {role.name}
                  </strong>
                  ?
                  <br />
                  Các người dùng đang gán vai trò này có thể bị hạn chế quyền truy cập vào các tính năng tương ứng.
                </>
              ) : (
                <>
                  Bạn có chắc chắn muốn kích hoạt lại vai trò{" "}
                  <strong className="text-foreground uppercase tracking-wide">
                    {role.name}
                  </strong>
                  ?
                  <br />
                  Vai trò này sẽ có hiệu lực hoạt động trở lại bình thường trong toàn bộ hệ thống.
                </>
              )}
            </span>
          </DialogDescription>
        </DialogHeader>

        {isSystemAdminRole && isActive && (
          <div className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-left flex items-start gap-2.5">
            <AlertTriangle className="size-4 text-destructive shrink-0 mt-0.5" />
            <p className="text-[11px] text-destructive leading-relaxed">
              <strong>Cảnh báo quan trọng:</strong> Đây là vai trò Quản trị viên cấp cao nhất (System Admin). Vô hiệu hóa vai trò này có thể làm ảnh hưởng đến quyền quản trị hệ thống!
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
            Hủy
          </Button>
          <Button
            type="button"
            size="sm"
            variant={isActive ? "destructive" : "default"}
            className="rounded-xl px-6 shadow-sm sm:order-2 text-xs"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 size-3.5 animate-spin" />
                Đang xử lý...
              </>
            ) : isActive ? (
              "Xác nhận vô hiệu hóa"
            ) : (
              "Xác nhận kích hoạt"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
