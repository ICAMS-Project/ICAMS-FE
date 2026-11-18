import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, KeyRound, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Button } from "@/shared/components/ui/button";
import {
  changePasswordSchema,
  translateAuthError,
  type ChangePasswordSchemaType,
} from "../schema";
import { useChangePasswordMutation } from "../hooks/useAuthMutation";
import { useTranslation } from "@/shared/i18n";

interface ChangePasswordFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  isModal?: boolean;
}

export function ChangePasswordForm({
  onSuccess,
  onCancel,
  isModal = false,
}: ChangePasswordFormProps) {
  const { tr } = useTranslation();
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordSchemaType>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onChange",
  });

  const changePasswordMutation = useChangePasswordMutation({
    onSuccess: () => {
      reset();
      onSuccess?.();
    },
  });

  const newPasswordValue = watch("newPassword") || "";

  // Password requirement checks
  const hasMinLength = newPasswordValue.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPasswordValue);
  const hasNumber = /[0-9]/.test(newPasswordValue);
  const hasSpecialChar = /[!@#$%^&*]/.test(newPasswordValue);

  const onSubmit = (data: ChangePasswordSchemaType) => {
    changePasswordMutation.mutate({
      oldPassword: data.oldPassword,
      newPassword: data.newPassword,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* MẬT KHẨU CŨ */}
      <div className="space-y-1.5">
        <Label htmlFor="oldPassword">{tr("Mật khẩu hiện tại", "Current Password")}</Label>
        <div className="relative">
          <Input
            id="oldPassword"
            type={showOldPassword ? "text" : "password"}
            placeholder={tr("Nhập mật khẩu hiện tại", "Enter current password")}
            {...register("oldPassword")}
            className={errors.oldPassword ? "border-destructive pr-10" : "pr-10"}
            autoComplete="current-password"
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => setShowOldPassword((prev) => !prev)}
            tabIndex={-1}
          >
            {showOldPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.oldPassword && (
          <p className="text-xs text-destructive">
            {translateAuthError(errors.oldPassword.message, tr)}
          </p>
        )}
      </div>

      {/* MẬT KHẨU MỚI */}
      <div className="space-y-1.5">
        <Label htmlFor="newPassword">{tr("Mật khẩu mới", "New Password")}</Label>
        <div className="relative">
          <Input
            id="newPassword"
            type={showNewPassword ? "text" : "password"}
            placeholder={tr("Nhập mật khẩu mới (tối thiểu 8 ký tự)", "Enter new password (minimum 8 characters)")}
            {...register("newPassword")}
            className={errors.newPassword ? "border-destructive pr-10" : "pr-10"}
            autoComplete="new-password"
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => setShowNewPassword((prev) => !prev)}
            tabIndex={-1}
          >
            {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.newPassword && (
          <p className="text-xs text-destructive">
            {translateAuthError(errors.newPassword.message, tr)}
          </p>
        )}

        {/* Live validation checklist */}
        {newPasswordValue.length > 0 && (
          <div className="mt-2 space-y-1 rounded-lg border bg-muted/30 p-2.5 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">{tr("Yêu cầu mật khẩu:", "Password requirements:")}</p>
            <div className="grid grid-cols-2 gap-1 pt-1">
              <span
                className={`flex items-center gap-1.5 ${
                  hasMinLength ? "text-emerald-500 font-medium" : ""
                }`}
              >
                {hasMinLength ? (
                  <CheckCircle2 className="size-3.5" />
                ) : (
                  <XCircle className="size-3.5" />
                )}
                {tr("Tối thiểu 8 ký tự", "At least 8 characters")}
              </span>
              <span
                className={`flex items-center gap-1.5 ${
                  hasUppercase ? "text-emerald-500 font-medium" : ""
                }`}
              >
                {hasUppercase ? (
                  <CheckCircle2 className="size-3.5" />
                ) : (
                  <XCircle className="size-3.5" />
                )}
                {tr("Ít nhất 1 chữ hoa", "At least 1 uppercase letter")}
              </span>
              <span
                className={`flex items-center gap-1.5 ${
                  hasNumber ? "text-emerald-500 font-medium" : ""
                }`}
              >
                {hasNumber ? (
                  <CheckCircle2 className="size-3.5" />
                ) : (
                  <XCircle className="size-3.5" />
                )}
                {tr("Ít nhất 1 chữ số", "At least 1 number")}
              </span>
              <span
                className={`flex items-center gap-1.5 ${
                  hasSpecialChar ? "text-emerald-500 font-medium" : ""
                }`}
              >
                {hasSpecialChar ? (
                  <CheckCircle2 className="size-3.5" />
                ) : (
                  <XCircle className="size-3.5" />
                )}
                {tr("Ký tự đặc biệt (!@#$%^&*)", "Special character (!@#$%^&*)")}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* XÁC NHẬN MẬT KHẨU MỚI */}
      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">{tr("Xác nhận mật khẩu mới", "Confirm New Password")}</Label>
        <div className="relative">
          <Input
            id="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            placeholder={tr("Nhập lại mật khẩu mới", "Re-enter new password")}
            {...register("confirmPassword")}
            className={errors.confirmPassword ? "border-destructive pr-10" : "pr-10"}
            autoComplete="new-password"
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            tabIndex={-1}
          >
            {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="text-xs text-destructive">
            {translateAuthError(errors.confirmPassword.message, tr)}
          </p>
        )}
      </div>

      {/* FOOTER ACTIONS */}
      <div className={`pt-2 flex items-center ${isModal ? "justify-end gap-2" : "justify-start"}`}>
        {isModal && onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={changePasswordMutation.isPending}
          >
            {tr("Hủy", "Cancel")}
          </Button>
        )}
        <Button
          type="submit"
          className="gap-2"
          disabled={changePasswordMutation.isPending}
        >
          {changePasswordMutation.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {tr("Đang cập nhật...", "Updating...")}
            </>
          ) : (
            <>
              <KeyRound className="size-4" />
              {tr("Cập nhật mật khẩu", "Update Password")}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
