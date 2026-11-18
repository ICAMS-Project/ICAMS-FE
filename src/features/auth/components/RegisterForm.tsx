import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  useRegisterMutation,
  useVerifyEmailMutation,
  useResendOtpMutation,
} from "../hooks/useAuthMutation";
import { registerSchema, translateAuthError, type RegisterFormInput } from "../schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { Label } from "@/shared/components/ui/label";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useTranslation } from "@/shared/i18n";

export function RegisterForm() {
  const { tr } = useTranslation();
  const [step, setStep] = useState<"register" | "verify">("register");
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [unverifiedAlert, setUnverifiedAlert] = useState<string | null>(null);

  const verifyEmailMutation = useVerifyEmailMutation();
  const resendOtpMutation = useResendOtpMutation();

  const registerMutation = useRegisterMutation({
    onSuccess: () => {
      setStep("verify");
      setResendCountdown(60);
      setUnverifiedAlert(null);
    },
    onError: (error) => {
      const msg = error.response?.data?.message || "";
      if (msg.includes("chưa xác thực") || msg.toLowerCase().includes("unverified")) {
        setUnverifiedAlert(msg);
      }
    },
  });

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormInput>({
    mode: "onTouched",
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  // Countdown timer for resend OTP
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const interval = setInterval(() => {
      setResendCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCountdown]);

  const onSubmit = async (data: RegisterFormInput) => {
    const normalizedEmail = data.email.trim().toLowerCase();
    setRegisteredEmail(normalizedEmail);
    setUnverifiedAlert(null);
    registerMutation.mutate({
      fullName: data.fullName.trim(),
      email: normalizedEmail,
      password: data.password,
    });
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = registeredEmail.trim().toLowerCase();
    const cleanOtp = otp.trim();

    if (!cleanEmail) {
      toast.error(
        tr(
          "Vui lòng nhập địa chỉ email cần xác thực",
          "Please enter the email address to verify"
        ),
        { id: "verify-missing-email" }
      );
      return;
    }

    if (cleanOtp.length !== 6) {
      toast.error(
        tr("Vui lòng nhập đủ 6 chữ số mã OTP", "Please enter all 6 digits of the OTP code"),
        { id: "verify-missing-otp" }
      );
      return;
    }

    verifyEmailMutation.mutate({
      email: cleanEmail,
      otp: cleanOtp,
    });
  };

  const handleResendOtp = () => {
    const cleanEmail = registeredEmail.trim().toLowerCase();
    if (!cleanEmail) {
      toast.error(
        tr(
          "Vui lòng nhập email trước khi gửi lại OTP",
          "Please enter your email before resending OTP"
        ),
        { id: "resend-missing-email" }
      );
      return;
    }
    if (resendCountdown > 0) return;
    resendOtpMutation.mutate(
      { email: cleanEmail },
      {
        onSuccess: () => {
          setResendCountdown(60);
        },
      },
    );
  };

  const handleSwitchToVerify = () => {
    const formEmail = getValues("email")?.trim().toLowerCase();
    if (formEmail) {
      setRegisteredEmail(formEmail);
    }
    setStep("verify");
  };

  // STEP 2: GIAO DIỆN NHẬP MÃ OTP
  if (step === "verify") {
    return (
      <form onSubmit={handleVerifyOtp} className="space-y-4 animate-in fade-in-50 duration-200">
        <button
          type="button"
          onClick={() => setStep("register")}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          {tr("Quay lại form đăng ký", "Back to registration form")}
        </button>

        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
            <ShieldCheck className="size-6" />
          </div>
          <h3 className="text-lg font-bold text-foreground">
            {tr("Xác thực tài khoản", "Verify Account")}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {tr(
              "Nhập mã OTP gồm 6 chữ số được gửi về email của bạn để kích hoạt tài khoản.",
              "Enter the 6-digit OTP code sent to your email to activate your account."
            )}
          </p>
        </div>

        {/* EMAIL INPUT (CÓ THỂ XEM VÀ CHỈNH SỬA) */}
        <div className="space-y-1.5">
          <Label htmlFor="verify-email">{tr("Email tài khoản", "Account Email")}</Label>
          <Input
            id="verify-email"
            type="email"
            placeholder="example@gmail.com"
            value={registeredEmail}
            onChange={(e) => setRegisteredEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>

        {/* OTP INPUT */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="otp">{tr("Mã xác thực OTP", "OTP Verification Code")}</Label>
            <span className="text-[11px] text-muted-foreground">
              {tr("6 chữ số", "6 digits")}
            </span>
          </div>
          <Input
            id="otp"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="••••••"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="h-12 text-center font-mono text-2xl tracking-[0.35em] placeholder:tracking-normal placeholder:font-sans"
            autoFocus
            required
          />
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            {tr("Chưa nhận được mã?", "Didn't receive the code?")}
          </span>
          <button
            type="button"
            onClick={handleResendOtp}
            disabled={resendCountdown > 0 || resendOtpMutation.isPending || !registeredEmail.trim()}
            className="font-medium text-primary hover:underline disabled:opacity-50 disabled:no-underline"
          >
            {resendOtpMutation.isPending
              ? tr("Đang gửi...", "Sending...")
              : resendCountdown > 0
                ? tr(`Gửi lại sau (${resendCountdown}s)`, `Resend in (${resendCountdown}s)`)
                : tr("Gửi lại mã OTP", "Resend OTP code")}
          </button>
        </div>

        <Button
          type="submit"
          className="w-full flex items-center justify-center h-10"
          disabled={!registeredEmail.trim() || otp.trim().length !== 6 || verifyEmailMutation.isPending}
        >
          {verifyEmailMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {tr("Đang xác thực...", "Verifying...")}
            </>
          ) : (
            tr("Kích hoạt tài khoản", "Activate Account")
          )}
        </Button>

        <div className="text-center text-xs text-muted-foreground pt-1">
          <span>{tr("Đã kích hoạt tài khoản? ", "Account activated? ")}</span>
          <Link to="/login" className="text-primary hover:underline font-medium">
            {tr("Đăng nhập ngay", "Sign in now")}
          </Link>
        </div>
      </form>
    );
  }

  // STEP 1: GIAO DIỆN FORM ĐĂNG KÝ
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* CẢNH BÁO EMAIL ĐÃ ĐĂNG KÝ NHƯNG CHƯA XÁC THỰC */}
      {unverifiedAlert && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400 space-y-2">
          <div className="flex items-start gap-2">
            <ShieldAlert className="size-4 shrink-0 mt-0.5" />
            <span>{unverifiedAlert}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSwitchToVerify}
            className="w-full h-8 text-xs border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
          >
            {tr("Chuyển sang bước nhập mã OTP kích hoạt →", "Proceed to OTP activation step →")}
          </Button>
        </div>
      )}

      {/* FULL NAME */}
      <div className="space-y-2">
        <Label htmlFor="fullName">{tr("Họ và tên", "Full Name")}</Label>
        <Input
          id="fullName"
          type="text"
          placeholder={tr("Nguyễn Văn A", "John Doe")}
          {...register("fullName")}
          className={errors.fullName ? "border-destructive" : ""}
          autoComplete="name"
        />
        {errors.fullName && (
          <p className="text-destructive text-xs">
            {translateAuthError(errors.fullName.message, tr)}
          </p>
        )}
      </div>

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
          <p className="text-destructive text-xs">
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
            autoComplete="new-password"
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
        {errors.password ? (
          <p className="text-destructive text-xs">
            {translateAuthError(errors.password.message, tr)}
          </p>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            {tr(
              "Tối thiểu 8 ký tự, gồm ít nhất 1 chữ hoa, 1 số và 1 ký tự đặc biệt",
              "At least 8 characters, including 1 uppercase letter, 1 number, and 1 special character"
            )}
          </p>
        )}
      </div>

      {/* CONFIRM PASSWORD */}
      <div className="space-y-2">
        <Label htmlFor="confirmPassword">
          {tr("Xác nhận mật khẩu", "Confirm Password")}
        </Label>
        <div className="relative">
          <Input
            id="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            placeholder="••••••••"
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
          <p className="text-destructive text-xs">
            {translateAuthError(errors.confirmPassword.message, tr)}
          </p>
        )}
      </div>

      {/* OTP NOTICE */}
      <div className="flex items-start gap-2 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
        <MailCheck className="size-4 text-primary shrink-0 mt-0.5" />
        <span>
          {tr(
            "Hệ thống sẽ gửi mã OTP xác thực về email sau khi bạn bấm đăng ký.",
            "The system will send an OTP verification code to your email after you sign up."
          )}
        </span>
      </div>

      {/* SUBMIT BUTTON */}
      <Button
        type="submit"
        className="w-full flex items-center justify-center"
        disabled={registerMutation.isPending || isSubmitting}
      >
        {registerMutation.isPending || isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {tr("Đang đăng ký...", "Signing up...")}
          </>
        ) : (
          tr("Đăng ký", "Sign up")
        )}
      </Button>

      <div className="flex items-center justify-between text-sm pt-1">
        <button
          type="button"
          onClick={handleSwitchToVerify}
          className="text-xs text-primary hover:underline font-medium"
        >
          {tr("Nhập mã OTP đã nhận", "Enter received OTP")}
        </button>

        <div className="text-sm">
          <span className="text-muted-foreground">
            {tr("Đã có tài khoản? ", "Already have an account? ")}
          </span>
          <Link to="/login" className="text-primary hover:underline font-medium">
            {tr("Đăng nhập", "Sign in")}
          </Link>
        </div>
      </div>
    </form>
  );
}


