import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, translateAuthError, type LoginSchemaType } from "../schema";
import { useForm } from "react-hook-form";
import {
  useLoginMutation,
  useResendOtpMutation,
  useVerifyEmailMutation,
} from "../hooks/useAuthMutation";
import { Label } from "@/shared/components/ui/label";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { Link } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Loader2, Lock, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { useTranslation } from "@/shared/i18n";

export function LoginForm() {
  const { tr } = useTranslation();
  const [lockedAlert, setLockedAlert] = useState<{ email: string; message: string } | null>(null);
  const loginMutation = useLoginMutation({
    onAccountLocked: (email, message) =>
      setLockedAlert({ email: email.trim().toLowerCase(), message }),
    onLoginSuccess: () => setLockedAlert(null),
  });
  const resendOtpMutation = useResendOtpMutation();
  const verifyEmailMutation = useVerifyEmailMutation();

  const [showPassword, setShowPassword] = useState(false);

  // Verify Email & Resend OTP Modal State
  const [isVerifyDialogOpen, setIsVerifyDialogOpen] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState("");
  const [verifyOtp, setVerifyOtp] = useState("");

  // Forgot Password Modal State
  const [isForgotDialogOpen, setIsForgotDialogOpen] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoginSchemaType>({
    mode: "onSubmit",
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const currentEmail = watch("email");

  const onSubmit = async (data: LoginSchemaType) => {
    loginMutation.mutate({
      email: data.email.trim().toLowerCase(),
      password: data.password,
    });
  };

  const handleOpenVerifyDialog = () => {
    if (currentEmail) {
      setVerifyEmail(currentEmail.trim().toLowerCase());
    }
    setVerifyOtp("");
    setIsVerifyDialogOpen(true);
  };

  const handleVerifyEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyEmail.trim() || !verifyOtp.trim()) return;
    verifyEmailMutation.mutate(
      { email: verifyEmail.trim().toLowerCase(), otp: verifyOtp.trim() },
      {
        onSuccess: () => {
          setIsVerifyDialogOpen(false);
        },
      },
    );
  };

  const handleResendOtp = () => {
    if (!verifyEmail.trim()) return;
    resendOtpMutation.mutate({ email: verifyEmail.trim().toLowerCase() });
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* EMAIL */}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="example@gmail.com"
            {...register("email", {
              onChange: (e) => {
                e.target.value = e.target.value.toLowerCase();
              },
            })}
            className={errors.email ? "border-destructive" : ""}
            autoComplete="email"
          />
          {errors.email && (
            <p className="text-xs text-destructive">
              {translateAuthError(errors.email.message, tr)}
            </p>
          )}
        </div>

        {/* PASSWORD */}
        <div className="space-y-2">
          <Label htmlFor="password">{tr("Mật khẩu", "Password")}</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              {...register("password")}
              className={errors.password ? "border-destructive pr-10" : "pr-10"}
              autoComplete="current-password"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword((prev) => !prev)}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-destructive">
              {translateAuthError(errors.password.message, tr)}
            </p>
          )}
        </div>

        {/* FORGOT PASSWORD & VERIFY ACCOUNT LINK */}
        <div className="flex items-center justify-between text-xs pt-0.5">
          <button
            type="button"
            onClick={() => setIsForgotDialogOpen(true)}
            className="text-primary hover:underline font-medium"
          >
            {tr("Quên mật khẩu?", "Forgot password?")}
          </button>

          <button
            type="button"
            onClick={handleOpenVerifyDialog}
            className="text-muted-foreground hover:text-primary hover:underline transition-colors"
          >
            {tr("Chưa xác thực email / OTP?", "Unverified email / OTP?")}
          </button>
        </div>

        {/* ACCOUNT LOCKED ALERT */}
        {lockedAlert &&
          lockedAlert.email === (currentEmail || "").trim().toLowerCase() && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
            >
              <Lock className="mt-0.5 size-4 shrink-0" />
              <span>{lockedAlert.message}</span>
            </div>
          )}

        {/* SUBMIT BUTTON */}
        <Button
          type="submit"
          className="w-full flex items-center justify-center"
          disabled={loginMutation.isPending || isSubmitting}
        >
          {loginMutation.isPending || isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {tr("Đang đăng nhập...", "Signing in...")}
            </>
          ) : (
            tr("Đăng nhập", "Sign in")
          )}
        </Button>

        {/* SIGN UP REDIRECT */}
        <div className="text-center text-sm">
          <span className="text-muted-foreground">
            {tr("Chưa có tài khoản? ", "Don't have an account? ")}
          </span>
          <Link
            to="/register"
            className="text-primary hover:underline font-medium"
          >
            {tr("Đăng ký ngay", "Sign up now")}
          </Link>
        </div>
      </form>

      {/* VERIFY EMAIL & RESEND OTP DIALOG */}
      <Dialog open={isVerifyDialogOpen} onOpenChange={setIsVerifyDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleVerifyEmail}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" />
                {tr("Xác thực tài khoản bằng OTP", "Verify Account via OTP")}
              </DialogTitle>
              <DialogDescription>
                {tr(
                  "Nhập email và mã OTP được gửi về hộp thư để kích hoạt tài khoản của bạn.",
                  "Enter your email and the OTP code sent to your inbox to activate your account."
                )}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="verify-email">
                  {tr("Email tài khoản", "Account Email")}
                </Label>
                <Input
                  id="verify-email"
                  type="email"
                  value={verifyEmail}
                  onChange={(e) => setVerifyEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="verify-otp">{tr("Mã OTP", "OTP Code")}</Label>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendOtpMutation.isPending || !verifyEmail.trim()}
                    className="text-xs text-primary hover:underline font-medium disabled:opacity-50"
                  >
                    {resendOtpMutation.isPending
                      ? tr("Đang gửi...", "Sending...")
                      : tr("Gửi lại OTP", "Resend OTP")}
                  </button>
                </div>
                <Input
                  id="verify-otp"
                  type="text"
                  value={verifyOtp}
                  onChange={(e) => setVerifyOtp(e.target.value)}
                  placeholder="123456"
                  required
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsVerifyDialogOpen(false)}
                disabled={verifyEmailMutation.isPending}
              >
                {tr("Đóng", "Close")}
              </Button>
              <Button
                type="submit"
                disabled={
                  verifyEmailMutation.isPending ||
                  !verifyEmail.trim() ||
                  !verifyOtp.trim()
                }
              >
                {verifyEmailMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {tr("Đang kích hoạt...", "Activating...")}
                  </>
                ) : (
                  tr("Kích hoạt tài khoản", "Activate Account")
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* FORGOT & RESET PASSWORD DIALOG */}
      <Dialog open={isForgotDialogOpen} onOpenChange={setIsForgotDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="size-5 text-primary" />
              {tr("Khôi phục mật khẩu", "Password Recovery")}
            </DialogTitle>
            <DialogDescription>
              {tr(
                "Nhập email tài khoản để nhận mã OTP xác thực và đặt lại mật khẩu mới.",
                "Enter your account email to receive an OTP verification code and reset your password."
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            <ForgotPasswordForm
              isModal
              initialEmail={currentEmail}
              onSuccess={() => setIsForgotDialogOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}


