import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { UserCheck, Loader2, Shield, User as UserIcon, Search, AlertCircle } from "lucide-react";
import { assignUserRoleSchema, type AssignUserRoleFormData } from "../schema";
import { useRoles, useAssignUserRole } from "../hooks";
import { useUsers } from "@/features/users/hooks";
import { getRoleDisplayName } from "@/shared/utils/role";
import type { AssignRoleModalProps } from "../types";
import { useTranslation } from "@/shared/i18n";

export function AssignRoleModal({
  open,
  onOpenChange,
  defaultRoleId,
  defaultUserId,
}: AssignRoleModalProps) {
  const { tr } = useTranslation();
  const { data: rolesData, isLoading: isLoadingRoles } = useRoles();
  const { data: usersData, isLoading: isLoadingUsers } = useUsers();
  const [userSearch, setUserSearch] = useState("");

  const roles = Array.isArray(rolesData) ? rolesData.filter(Boolean) : [];
  const users = Array.isArray(usersData) ? usersData.filter(Boolean) : [];

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<AssignUserRoleFormData>({
    resolver: zodResolver(assignUserRoleSchema),
    defaultValues: {
      userId: defaultUserId || "",
      roleId: defaultRoleId || "",
    },
  });

  const selectedUserId = watch("userId");
  const selectedRoleId = watch("roleId");

  useEffect(() => {
    if (open) {
      reset({
        userId: defaultUserId || "",
        roleId: defaultRoleId || "",
      });
      setUserSearch("");
    }
  }, [open, defaultRoleId, defaultUserId, reset]);

  const assignMutation = useAssignUserRole({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  const onSubmit = (data: AssignUserRoleFormData) => {
    assignMutation.mutate({
      userId: data.userId,
      roleId: data.roleId,
    });
  };

  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase().trim();
    return (
      (u.fullName || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q)
    );
  });

  const selectedUser = users.find((u) => u.id === selectedUserId);
  const selectedRole = roles.find((r) => r.id === selectedRoleId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <UserCheck className="size-4" />
            </div>
            {tr("Gán vai trò cho người dùng", "Assign Role to User")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {tr("Chọn người dùng và vai trò để cập nhật quyền truy cập tương ứng trong hệ thống.", "Select a user and role to update their access permissions in the system.")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* Chọn Người dùng */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <UserIcon className="size-3.5 text-muted-foreground" />
                {tr("Người dùng nhận vai trò", "Target User")} <span className="text-destructive">*</span>
              </span>
              {selectedUser && (
                <span className="text-[10px] text-muted-foreground">
                  {tr("Vai trò hiện tại:", "Current role:")} <strong className="text-foreground">{getRoleDisplayName(selectedUser.role)}</strong>
                </span>
              )}
            </label>

            {/* Quick search input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder={tr("Tìm nhanh người dùng theo họ tên, email...", "Quick search user by name, email...")}
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="h-8 w-full rounded-xl border border-input bg-muted/40 pl-8 pr-3 text-xs outline-none focus:border-primary focus:bg-background"
              />
            </div>

            <select
              {...register("userId")}
              disabled={isLoadingUsers}
              className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring"
            >
              <option value="">{tr(`-- Chọn người dùng (${filteredUsers.length} tài khoản) --`, `-- Select user (${filteredUsers.length} accounts) --`)}</option>
              {filteredUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName || tr("Chưa đặt tên", "Unnamed")} ({u.email}) - [{getRoleDisplayName(u.role)}]
                </option>
              ))}
            </select>
            {errors.userId && (
              <p className="text-[11px] font-medium text-destructive flex items-center gap-1">
                <AlertCircle className="size-3" />
                {errors.userId.message}
              </p>
            )}
          </div>

          {/* Chọn Vai trò */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Shield className="size-3.5 text-muted-foreground" />
              {tr("Vai trò cần gán", "Role to Assign")} <span className="text-destructive">*</span>
            </label>
            <select
              {...register("roleId")}
              disabled={isLoadingRoles}
              className="h-9 w-full rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-ring capitalize"
            >
              <option value="">{tr(`-- Chọn vai trò (${roles.length} vai trò) --`, `-- Select role (${roles.length} roles) --`)}</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {getRoleDisplayName(r.name)} {r.isActive !== "active" ? tr("(Đã vô hiệu hóa)", "(Disabled)") : ""}
                </option>
              ))}
            </select>
            {errors.roleId && (
              <p className="text-[11px] font-medium text-destructive flex items-center gap-1">
                <AlertCircle className="size-3" />
                {errors.roleId.message}
              </p>
            )}
          </div>

          {/* Summary Preview Box */}
          {selectedUser && selectedRole && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-1 text-xs">
              <div className="font-semibold text-foreground flex items-center justify-between">
                <span>{tr("Xác nhận thông tin gán:", "Assignment Summary:")}</span>
                <span className="capitalize font-bold text-primary">
                  {getRoleDisplayName(selectedRole.name)}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {tr("Tài khoản", "Account")} <strong className="text-foreground">{selectedUser.fullName || selectedUser.email}</strong> {tr("sẽ được chuyển từ vai trò", "will be changed from role")}{" "}
                <span className="line-through text-muted-foreground/80">
                  {getRoleDisplayName(selectedUser.role)}
                </span>{" "}
                {tr("sang vai trò mới:", "to new role:")} <strong className="text-primary capitalize">{getRoleDisplayName(selectedRole.name)}</strong>.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={assignMutation.isPending}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={assignMutation.isPending}
              className="shadow-sm gap-1.5"
            >
              {assignMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang gán vai trò...", "Assigning role...")}
                </>
              ) : (
                <>
                  <UserCheck className="size-3.5" />
                  {tr("Xác nhận gán vai trò", "Confirm Role Assignment")}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
