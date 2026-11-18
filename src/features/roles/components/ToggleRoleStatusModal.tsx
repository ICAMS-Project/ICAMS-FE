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
import { isSystemAdmin, getRoleDisplayName } from "@/shared/utils/role";
import type { ToggleRoleStatusModalProps } from "../types";
import { useTranslation } from "@/shared/i18n";

export function ToggleRoleStatusModal({
  role,
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: ToggleRoleStatusModalProps) {
  const { tr } = useTranslation();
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
            {isActive ? tr("Vô hiệu hóa vai trò", "Disable Role") : tr("Kích hoạt lại vai trò", "Reactivate Role")}
          </DialogTitle>
          <DialogDescription className="mt-2 text-xs text-muted-foreground text-center space-y-2">
            <span>
              {isActive ? (
                <>
                  {tr("Bạn có chắc chắn muốn vô hiệu hóa vai trò", "Are you sure you want to disable role")}{" "}
                  <strong className="text-foreground uppercase tracking-wide">
                    {getRoleDisplayName(role.name)}
                  </strong>
                  ?
                  <br />
                  {tr(
                    "Các người dùng đang gán vai trò này có thể bị hạn chế quyền truy cập vào các tính năng tương ứng.",
                    "Users assigned to this role may have restricted access to related features."
                  )}
                </>
              ) : (
                <>
                  {tr("Bạn có chắc chắn muốn kích hoạt lại vai trò", "Are you sure you want to reactivate role")}{" "}
                  <strong className="text-foreground uppercase tracking-wide">
                    {getRoleDisplayName(role.name)}
                  </strong>
                  ?
                  <br />
                  {tr(
                    "Vai trò này sẽ có hiệu lực hoạt động trở lại bình thường trong toàn bộ hệ thống.",
                    "This role will become active again across the entire system."
                  )}
                </>
              )}
            </span>
          </DialogDescription>
        </DialogHeader>

        {isSystemAdminRole && isActive && (
          <div className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-left flex items-start gap-2.5">
            <AlertTriangle className="size-4 text-destructive shrink-0 mt-0.5" />
            <p className="text-[11px] text-destructive leading-relaxed">
              <strong>{tr("Cảnh báo quan trọng:", "Important Warning:")}</strong>{" "}
              {tr(
                "Đây là vai trò Quản trị viên cấp cao nhất (Admin). Vô hiệu hóa vai trò này có thể làm ảnh hưởng đến quyền quản trị hệ thống!",
                "This is the highest Admin role. Disabling this role may affect system administration access!"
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
            variant={isActive ? "destructive" : "default"}
            className="rounded-xl px-6 shadow-sm sm:order-2 text-xs"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 size-3.5 animate-spin" />
                {tr("Đang xử lý...", "Processing...")}
              </>
            ) : isActive ? (
              tr("Xác nhận vô hiệu hóa", "Confirm Disable")
            ) : (
              tr("Xác nhận kích hoạt", "Confirm Activate")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
