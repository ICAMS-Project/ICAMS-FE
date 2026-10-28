import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Button } from "@/shared/components/ui/button";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordSchemaType,
  type ResetPasswordFormInput,
} from "../schema";
import {
  useForgotPasswordMutation,
  useResetPasswordMutation,
} from "../hooks/useAuthMutation";

interface ForgotPasswordFormProps {
  initialEmail?: string;
  onSuccess?: () => void;
  isModal?: boolean;
}

export function ForgotPasswordForm({
  initialEmail = "",
  onSuccess,
  isModal = false,
}: ForgotPasswordFormProps) {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submittedEmail, setSubmittedEmail] = useState(initialEmail);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Countdown timer for resend OTP
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Form for Step 1: Forgot Password (Email only)
  const {
    register: registerEmail,
    handleSubmit: handleEmailSubmit,
    formState: { errors: emailErrors },
  } = useForm<ForgotPasswordSchemaType>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
  });

  // Form for Step 2: Reset Password (OTP + New Password + Confirm)
  const {
    register: registerReset,
    handleSubmit: handleResetSubmit,
    watch: watchReset,
    setValue: setResetValue,
    formState: { errors: resetErrors },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: initialEmail,
      otp: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onChange",
  });

  const forgotPasswordMutation = useForgotPasswordMutation({
    onSuccess: () => {
      setStep(2);
      setCountdown(60);
    },
  });

  const resetPasswordMutation = useResetPasswordMutation({
    onSuccess: () => {
      setStep(3);
      onSuccess?.();
    },
  });

  const onSendOtp = (data: ForgotPasswordSchemaType) => {
    setSubmittedEmail(data.email.trim());
    setResetValue("email", data.email.trim());
    forgotPasswordMutation.mutate({ email: data.email.trim() });
  };

  const onResendOtp = () => {
    if (countdown > 0 || !submittedEmail) return;
    forgotPasswordMutation.mutate({ email: submittedEmail });
  };

  const onResetSubmit = (data: ResetPasswordFormInput) => {
    resetPasswordMutation.mutate({
      email: submittedEmail,
      otp: data.otp.trim(),
      newPassword: data.newPassword,
    });
  };

  const newPasswordValue = watchReset("newPassword") || "";
  const hasMinLength = newPasswordValue.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPasswordValue);
  const hasNumber = /[0-9]/.test(newPasswordValue);
  const hasSpecialChar = /[!@#$%^&*]/.test(newPasswordValue);

  // ----------------------------------------------------
  // STEP 3: THÀNH CÔNG
  // ----------------------------------------------------
  if (step === 3) {
    return (
      <div className="space-y-6 text-center py-4">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 ring-8 ring-emerald-500/5">
          <CheckCircle2 className="size-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold tracking-tight text-foreground">
            Đặt lại mật khẩu thành công!
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Mật khẩu mới của bạn đã được cập nhật thành công. Bạn có thể sử dụng mật khẩu này để đăng nhập ngay bây giờ.
          </p>
        </div>
        <div>
          <Button
            type="button"
            className="w-full h-11 rounded-xl"
            onClick={() => {
              if (isModal) {
                onSuccess?.();
              } else {
                navigate("/login");
              }
            }}
          >
            Đăng nhập ngay
          </Button>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // STEP 1: NHẬP EMAIL ĐỂ GỬI MÃ OTP
  // ----------------------------------------------------
  if (step === 1) {
    return (
      <form onSubmit={handleEmailSubmit(onSendOtp)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="forgot-email">Địa chỉ Email</Label>
          <div className="relative">
            <Input
              id="forgot-email"
              type="email"
              placeholder="example@gmail.com"
              {...registerEmail("email")}
              className={emailErrors.email ? "border-destructive pl-10" : "pl-10"}
              autoComplete="email"
            />
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          </div>
          {emailErrors.email && (
            <p className="text-xs text-destructive">{emailErrors.email.message}</p>
          )}
        </div>

        <Button
          type="submit"
          className="w-full h-11 rounded-xl font-medium"
          disabled={forgotPasswordMutation.isPending}
        >
          {forgotPasswordMutation.isPending ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Đang gửi mã xác thực...
            </>
          ) : (
            <>
              <KeyRound className="mr-2 size-4" />
              Gửi mã OTP qua email
            </>
          )}
        </Button>

        {!isModal && (
          <div className="text-center pt-2">
            <Link
              to="/login"
              className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
            >
              <ArrowLeft className="mr-1.5 size-3.5" />
              Quay lại đăng nhập
            </Link>
          </div>
        )}
      </form>
    );
  }

  // ----------------------------------------------------
  // STEP 2: NHẬP OTP & ĐẶT LẠI MẬT KHẨU
  // ----------------------------------------------------
  return (
    <form onSubmit={handleResetSubmit(onResetSubmit)} className="space-y-4">
      {/* Email note with change email option */}
      <div className="flex items-center justify-between rounded-xl bg-muted/40 p-3 text-xs border border-border/50">
        <div>
          <span className="text-muted-foreground">Mã OTP gửi đến: </span>
          <span className="font-semibold text-foreground">{submittedEmail}</span>
        </div>
        <button
          type="button"
          onClick={() => setStep(1)}
          className="text-primary hover:underline font-medium text-xs ml-2"
        >
          Đổi email
        </button>
      </div>

      {/* OTP INPUT */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="otp">Mã xác thực OTP</Label>
          <button
            type="button"
            onClick={onResendOtp}
            disabled={countdown > 0 || forgotPasswordMutation.isPending}
            className={`text-xs flex items-center gap-1 font-medium ${
              countdown > 0
                ? "text-muted-foreground cursor-not-allowed"
                : "text-primary hover:underline"
            }`}
          >
            <RefreshCw
              className={`size-3 ${forgotPasswordMutation.isPending ? "animate-spin" : ""}`}
            />
            {countdown > 0 ? `Gửi lại sau ${countdown}s` : "Gửi lại OTP"}
          </button>
        </div>
        <Input
          id="otp"
          type="text"
          placeholder="Nhập mã 6 chữ số từ email"
          {...registerReset("otp")}
          className={resetErrors.otp ? "border-destructive text-center tracking-widest font-mono text-base" : "text-center tracking-widest font-mono text-base"}
          maxLength={10}
          autoComplete="one-time-code"
        />
        {resetErrors.otp && (
          <p className="text-xs text-destructive">{resetErrors.otp.message}</p>
        )}
      </div>

      {/* MẬT KHẨU MỚI */}
      <div className="space-y-1.5">
        <Label htmlFor="reset-newPassword">Mật khẩu mới</Label>
        <div className="relative">
          <Input
            id="reset-newPassword"
            type={showNewPassword ? "text" : "password"}
            placeholder="Tối thiểu 8 ký tự"
            {...registerReset("newPassword")}
            className={resetErrors.newPassword ? "border-destructive pr-10" : "pr-10"}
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
        {resetErrors.newPassword && (
          <p className="text-xs text-destructive">{resetErrors.newPassword.message}</p>
        )}

        {/* Live validation checklist */}
        {newPasswordValue.length > 0 && (
          <div className="mt-2 space-y-1 rounded-lg border bg-muted/30 p-2 text-xs text-muted-foreground">
            <div className="grid grid-cols-2 gap-1">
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
                Tối thiểu 8 ký tự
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
                1 chữ in hoa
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
                1 chữ số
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
                Ký tự đặc biệt (!@#...)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* XÁC NHẬN MẬT KHẨU MỚI */}
      <div className="space-y-1.5">
        <Label htmlFor="reset-confirmPassword">Xác nhận mật khẩu mới</Label>
        <div className="relative">
          <Input
            id="reset-confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            placeholder="Nhập lại mật khẩu mới"
            {...registerReset("confirmPassword")}
            className={resetErrors.confirmPassword ? "border-destructive pr-10" : "pr-10"}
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
        {resetErrors.confirmPassword && (
          <p className="text-xs text-destructive">{resetErrors.confirmPassword.message}</p>
        )}
      </div>

      <div className="pt-2 flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          className="flex-1 h-11 rounded-xl"
          onClick={() => setStep(1)}
          disabled={resetPasswordMutation.isPending}
        >
          Quay lại
        </Button>
        <Button
          type="submit"
          className="flex-[2] h-11 rounded-xl font-medium"
          disabled={resetPasswordMutation.isPending}
        >
          {resetPasswordMutation.isPending ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Đang xử lý...
            </>
          ) : (
            "Xác nhận đổi mật khẩu"
          )}
        </Button>
      </div>
    </form>
  );
}
