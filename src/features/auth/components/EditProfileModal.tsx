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
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { User, Mail, Phone, Shield, Lock, Loader2, UserCheck } from "lucide-react";
import {
  updateProfileSchema,
  translateAuthError,
  type UpdateProfileSchemaType,
} from "../schema";
import { useUpdateUser } from "@/features/users/hooks";
import type { CurrentUser } from "../types";
import { useTranslation } from "@/shared/i18n";
import { getRoleDisplayName } from "@/shared/utils/role";

interface EditProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUser: CurrentUser | null;
}

export function EditProfileModal({
  open,
  onOpenChange,
  currentUser,
}: EditProfileModalProps) {
  const { tr, isEnglish } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateProfileSchemaType>({
    resolver: zodResolver(updateProfileSchema),
    mode: "onChange",
    defaultValues: {
      fullName: "",
      email: "",
      phoneNumber: "",
    },
  });

  useEffect(() => {
    if (currentUser && open) {
      reset({
        fullName: currentUser.fullName || "",
        email: currentUser.email || "",
        phoneNumber: currentUser.phoneNumber || currentUser.phone || "",
      });
    }
  }, [currentUser, open, reset]);

  const updateMutation = useUpdateUser({
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  const onSubmit = (data: UpdateProfileSchemaType) => {
    if (!currentUser?.id) return;

    // Gọi API PATCH /users/{id} với fullName, email cố định, phoneNumber
    // TUYỆT ĐỐI KHÔNG gửi roleId và không cho phép thay đổi email
    updateMutation.mutate({
      id: currentUser.id,
      data: {
        fullName: data.fullName.trim(),
        email: currentUser.email || data.email.trim(),
        phoneNumber: data.phoneNumber?.trim() || undefined,
      },
    });
  };

  const roleName = getRoleDisplayName(currentUser?.role || "customer", isEnglish);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-lg font-semibold">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <UserCheck className="size-4" />
            </div>
            {tr("Cập nhật thông tin cá nhân", "Update Personal Information")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {tr("Chỉnh sửa thông tin hồ sơ của bạn. Email đăng nhập và vai trò trong hệ thống được cố định.", "Edit your profile details. Login email and system role cannot be changed.")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {/* Họ và tên */}
          <div className="space-y-1.5">
            <Label htmlFor="fullName" className="text-xs font-semibold flex items-center gap-1.5">
              <User className="size-3.5 text-muted-foreground" />
              {tr("Họ và tên", "Full Name")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="fullName"
              placeholder={tr("VD: Nguyen Van A", "E.g., John Doe")}
              {...register("fullName")}
              className={errors.fullName ? "border-destructive text-xs h-9" : "text-xs h-9"}
            />
            {errors.fullName && (
              <p className="text-[11px] font-medium text-destructive">
                {translateAuthError(errors.fullName.message, tr)}
              </p>
            )}
          </div>

          {/* Email - CỐ ĐỊNH, KHÔNG CHO PHÉP THAY ĐỔI */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="email" className="text-xs font-semibold flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" />
                {tr("Email đăng nhập", "Login Email")} <span className="text-destructive">*</span>
              </Label>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <Lock className="size-3" />
                {tr("Không thể sửa", "Read-only")}
              </span>
            </div>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
              disabled
              readOnly
              {...register("email")}
              className="text-xs h-9 bg-muted/60 text-muted-foreground cursor-not-allowed"
            />
          </div>

          {/* Số điện thoại */}
          <div className="space-y-1.5">
            <Label htmlFor="phoneNumber" className="text-xs font-semibold flex items-center gap-1.5">
              <Phone className="size-3.5 text-muted-foreground" />
              {tr("Số điện thoại", "Phone Number")}
            </Label>
            <Input
              id="phoneNumber"
              type="tel"
              placeholder={tr("VD: 0987654321", "E.g., 0987654321")}
              {...register("phoneNumber")}
              className={errors.phoneNumber ? "border-destructive text-xs h-9 font-mono" : "text-xs h-9 font-mono"}
            />
            {errors.phoneNumber && (
              <p className="text-[11px] font-medium text-destructive">
                {translateAuthError(errors.phoneNumber.message, tr)}
              </p>
            )}
          </div>

          {/* Vai trò - CỐ ĐỊNH, KHÔNG CHO PHÉP THAY ĐỔI */}
          <div className="space-y-1.5 rounded-2xl border border-border/50 bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Shield className="size-3.5 text-primary" />
                {tr("Vai trò trong hệ thống", "System Role")}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <Lock className="size-3" />
                {tr("Không thể sửa", "Read-only")}
              </span>
            </div>
            <div className="pt-1 flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground uppercase tracking-wider">
                {roleName}
              </span>
              <span className="text-[11px] text-muted-foreground italic">
                {tr("Cấp bởi Quản trị viên", "Granted by Administrator")}
              </span>
            </div>
          </div>

          {/* Nút hành động */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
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
              className="gap-1.5 shadow-sm"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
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
