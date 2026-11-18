import { Mic, ShieldCheck } from "lucide-react";
import { AuthVisualCard } from "../components/AuthVisualCard";
import { ForgotPasswordForm } from "../components/ForgotPasswordForm";
import { useTranslation } from "@/shared/i18n";

export default function ForgotPasswordPage() {
  const { tr } = useTranslation();

  return (
    <div
      className="
        relative
        min-h-screen
        w-full
        flex
        items-center
        justify-center
        bg-background
        p-4
        pt-24
      "
    >
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="
            absolute
            left-1/2 top-1/2
            size-[800px]
            -translate-x-1/2
            -translate-y-1/2
            rounded-full
            bg-primary/5
            blur-[120px]
          "
        />
      </div>

      {/* Centered Card Layout */}
      <div
        className="
          relative
          z-10
          flex
          w-full
          max-w-[850px]
          flex-col
          overflow-hidden
          rounded-3xl
          border
          bg-card/40
          shadow-2xl
          backdrop-blur-xl
          lg:flex-row
        "
      >
        {/* LEFT - GRAPHIC / INFO */}
        <div
          className="
            relative
            flex
            w-full
            flex-col
            justify-between
            bg-muted/30
            p-5
            sm:p-6
            lg:w-1/2
          "
        >
          {/* Top */}
          <div className="space-y-8">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div
                className="
                  flex size-10
                  items-center
                  justify-center
                  rounded-xl
                  bg-foreground
                  text-background
                "
              >
                <Mic className="size-[18px]" />
              </div>

              <span
                className="
                  text-lg
                  font-bold
                  tracking-[-0.02em]
                  text-foreground
                "
              >
                ICAMS
              </span>
            </div>

            {/* Hero copy */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <ShieldCheck className="size-3.5" />
                {tr("Khôi phục tài khoản", "Account Recovery")}
              </div>
              <h1
                className="
                  max-w-[480px]
                  text-2xl
                  font-black
                  leading-snug
                  tracking-tight
                  text-foreground
                  sm:text-3xl
                "
              >
                {tr("Khôi phục quyền truy cập vào", "Restore access to")}{" "}
                <span className="text-primary">ICAMS</span>
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {tr(
                  "Chúng tôi sẽ gửi mã OTP bảo mật đến email của bạn để xác thực và tiến hành tạo mật khẩu mới an toàn.",
                  "We will send a secure OTP code to your email to verify and safely create a new password."
                )}
              </p>
            </div>
          </div>

          {/* Graphic Preview */}
          <div className="mt-6">
            <AuthVisualCard />
          </div>
        </div>

        {/* RIGHT - FORM */}
        <div
          className="
            flex
            w-full
            flex-col
            justify-center
            bg-card
            p-5
            sm:p-8
            lg:w-1/2
          "
        >
          <div className="mx-auto w-full max-w-[360px]">
            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                {tr("Quên mật khẩu?", "Forgot password?")}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
                {tr(
                  "Nhập email của bạn để nhận mã OTP xác thực và đặt lại mật khẩu mới.",
                  "Enter your email to receive an OTP verification code and reset your password."
                )}
              </p>
            </div>

            <ForgotPasswordForm />
          </div>
        </div>
      </div>
    </div>
  );
}
