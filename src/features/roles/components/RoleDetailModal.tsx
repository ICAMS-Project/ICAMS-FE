import { useState } from "react";
import {
  Shield,
  Copy,
  Check,
  Edit2,
  Lock,
  Unlock,
  KeyRound,
  Calendar,
  UserCheck,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/shared/components/ui/dialog";
import { toast } from "sonner";
import { isSystemAdmin } from "@/shared/utils/role";
import type { RoleDetailModalProps } from "../types";

export function RoleDetailModal({
  role,
  open,
  onOpenChange,
  onEdit,
  onToggleStatus,
  onAssign,
}: RoleDetailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!role) return null;

  const isActive = role.isActive === "active";
  const isSystemAdminRole = isSystemAdmin(role?.name);

  const handleCopyId = () => {
    navigator.clipboard.writeText(role.id);
    setCopied(true);
    toast.success("Đã sao chép mã định danh vai trò vào bộ nhớ tạm");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Shield className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground capitalize">
                {role.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Chi tiết cấu hình và trạng thái của vai trò trong hệ thống
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Main Info Card */}
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            {/* Tên & Status */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  Tên vai trò
                </span>
                <p className="text-sm font-bold text-foreground capitalize">
                  {role.name}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  Trạng thái
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    isActive
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                      : "bg-destructive/10 text-destructive border border-destructive/20"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      isActive ? "bg-emerald-500 animate-pulse" : "bg-destructive"
                    }`}
                  />
                  {isActive ? "Đang hoạt động" : "Đã vô hiệu hóa"}
                </span>
              </div>
            </div>

            {/* Role ID with copy button */}
            <div className="pt-2 border-t border-border">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                Mã định danh (Role ID)
              </span>
              <div className="mt-1 flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 border border-border">
                <span className="text-xs font-mono text-foreground select-all break-all">
                  {role.id}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyId}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground shrink-0 ml-2"
                  title="Sao chép ID"
                >
                  {copied ? (
                    <Check className="size-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </Button>
              </div>
            </div>

            {/* Classification */}
            <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <KeyRound className="size-3.5 text-primary" />
                Phân loại vai trò:
              </span>
              <span className="font-semibold text-foreground">
                {isSystemAdminRole ? "Quản trị hệ thống (System Admin)" : "Vai trò người dùng / Nghiệp vụ"}
              </span>
            </div>

            {(role.createdAt || role.updatedAt) && (
              <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="size-3.5" />
                  Cập nhật lần cuối:
                </span>
                <span className="font-mono text-muted-foreground">
                  {role.updatedAt
                    ? new Date(role.updatedAt).toLocaleDateString("vi-VN")
                    : "-"}
                </span>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
            <div className="flex items-center gap-2">
              {onEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onEdit(role);
                  }}
                  className="text-xs gap-1.5"
                >
                  <Edit2 className="size-3.5" />
                  Chỉnh sửa
                </Button>
              )}
              {onAssign && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onAssign(role);
                  }}
                  className="text-xs gap-1.5 text-primary hover:text-primary hover:bg-primary/10"
                >
                  <UserCheck className="size-3.5" />
                  Gán người dùng
                </Button>
              )}
              {onToggleStatus && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onToggleStatus(role);
                  }}
                  className={`text-xs gap-1.5 ${
                    isActive
                      ? "text-destructive hover:text-destructive hover:bg-destructive/10"
                      : "text-emerald-600 hover:text-emerald-600 hover:bg-emerald-500/10"
                  }`}
                >
                  {isActive ? (
                    <>
                      <Lock className="size-3.5" />
                      Vô hiệu hóa
                    </>
                  ) : (
                    <>
                      <Unlock className="size-3.5" />
                      Kích hoạt
                    </>
                  )}
                </Button>
              )}
            </div>

            <Button
              variant="default"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs px-4"
            >
              Đóng
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
