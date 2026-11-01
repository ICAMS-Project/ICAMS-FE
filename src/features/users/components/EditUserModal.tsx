import { useEffect } from "react";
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
import { Edit3, Loader2, User as UserIcon, Mail, Phone, Shield, Lock } from "lucide-react";
import { updateUserSchema, type UpdateUserFormData } from "../schema";
import { useUpdateUser } from "../hooks";
import type { EditUserModalProps } from "../types";
import { getRoleDisplayName } from "@/shared/utils/role";
import { useTranslation } from "@/shared/i18n";

export function EditUserModal({
  user,
  open,
  onOpenChange,
}: EditUserModalProps) {
  const { tr } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateUserFormData>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phoneNumber: "",
      roleId: "",
    },
  });

  useEffect(() => {
    if (user && open) {
      const currentRoleId =
        typeof user.role === "object" && user.role && "id" in user.role
          ? String((user.role as { id: string }).id)
          : "";

      reset({
        fullName: user.fullName || "",
        email: user.email || "",
        phoneNumber: user.phoneNumber || user.phone || "",
        roleId: currentRoleId,
      });
    }
  }, [user, open, reset]);

  const updateMutation = useUpdateUser({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  const onSubmit = (data: UpdateUserFormData) => {
    if (!user) return;
    // API PATCH /users/{id} không hỗ trợ update role, chỉ cập nhật thông tin cá nhân
    updateMutation.mutate({
      id: user.id,
      data: {
        fullName: data.fullName,
        email: data.email,
        phoneNumber: data.phoneNumber?.trim() || undefined,
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Edit3 className="size-4" />
            </div>
            {tr("Cập nhật thông tin người dùng", "Update User Information")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {tr("Chỉnh sửa thông tin cá nhân và số điện thoại của tài khoản người dùng.", "Edit personal details and phone number of the user account.")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* Họ và tên */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <UserIcon className="size-3.5 text-muted-foreground" />
              {tr("Họ và tên", "Full Name")} <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              placeholder={tr("VD: Nguyen Van A", "E.g., John Doe")}
              {...register("fullName")}
              className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
            />
            {errors.fullName && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.fullName.message}
              </p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Mail className="size-3.5 text-muted-foreground" />
              Email <span className="text-destructive">*</span>
            </label>
            <input
              type="email"
              placeholder="name@example.com"
              {...register("email")}
              className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background"
            />
            {errors.email && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Số điện thoại */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Phone className="size-3.5 text-muted-foreground" />
              {tr("Số điện thoại", "Phone Number")}
            </label>
            <input
              type="tel"
              placeholder={tr("VD: 0987654321", "E.g., 0987654321")}
              {...register("phoneNumber")}
              className="h-9 w-full rounded-xl border border-input bg-muted/40 px-3 text-xs outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring focus:bg-background font-mono"
            />
            {errors.phoneNumber && (
              <p className="text-[11px] font-medium text-destructive">
                {errors.phoneNumber.message}
              </p>
            )}
          </div>

          {/* Vai trò (Cố định, không hỗ trợ đổi qua API PATCH /users/{id}) */}
          <div className="space-y-1.5 rounded-xl border border-border/50 bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Shield className="size-3.5 text-primary" />
                {tr("Vai trò tài khoản (Role)", "Account Role")}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <Lock className="size-3" />
                {tr("Không thể sửa qua API này", "Read-only here")}
              </span>
            </div>
            <div className="pt-1 flex items-center justify-between">
              <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                {user ? getRoleDisplayName(user.role) : tr("Chưa xác định", "Undefined")}
              </span>
              <span className="text-[11px] text-muted-foreground italic">
                {tr("Sử dụng Quản lý vai trò để phân quyền", "Use Role Management to assign roles")}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={updateMutation.isPending}
            >
              {tr("Hủy", "Cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={updateMutation.isPending}
              className="shadow-sm"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  {tr("Đang lưu...", "Saving...")}
                </>
              ) : (
                tr("Lưu thay đổi", "Save Changes")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
