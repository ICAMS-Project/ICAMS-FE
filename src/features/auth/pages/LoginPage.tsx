import { Mic } from "lucide-react";
import { LoginForm } from "../components/LoginForm";
import { AuthVisualCard } from "../components/AuthVisualCard";
import { AuthBackground } from "../components/AuthBackground";
import { useTranslation } from "@/shared/i18n";

export default function LoginPage() {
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
        overflow-hidden
      "
    >
      {/* Background decoration with falling tags & ambient glow */}
      <AuthBackground />

      {/* Centered Card Layout */}
      <div
        className="
          relative
          z-10
          flex
          w-full
          max-w-[860px]
          flex-col
          overflow-hidden
          rounded-3xl
          border
          border-border/80
          bg-card/85
          shadow-[0_20px_70px_-10px_rgba(0,0,0,0.1)]
          backdrop-blur-2xl
          ring-1
          ring-black/[0.04]
          dark:border-white/10
          dark:bg-card/75
          dark:shadow-[0_20px_70px_-10px_rgba(0,0,0,0.6)]
          dark:ring-white/[0.08]
          lg:flex-row
        "
      >
        {/* =================================================
            LEFT - GRAPHIC / INFO
        ================================================= */}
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
            <div className="space-y-5">
              <h1
                className="
                  max-w-[480px]
                  text-3xl
                  font-black
                  leading-[1.08]
                  tracking-[-0.04em]
                  text-foreground
                  xl:text-[36px]
                "
              >
                {tr("Mọi cuộc họp,", "Every meeting,")}
                <br />
                <span className="text-primary">
                  {tr("luôn trong tầm tay.", "always within reach.")}
                </span>
              </h1>
            </div>

            <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {tr(
                "Chuyển đổi âm thanh thành biên bản có cấu trúc, phân công công việc tự động và theo dõi tiến độ một cách liền mạch.",
                "Transform audio into structured meeting minutes, automate task assignments, and track progress seamlessly."
              )}
            </p>
          </div>

          {/* Graphic / Mockup Preview */}
          <AuthVisualCard />
        </div>

        {/* =================================================
            RIGHT - LOGIN FORM
        ================================================= */}
        <div
          className="
            flex
            w-full
            flex-col
            justify-center
            bg-card
            p-5
            sm:p-6
            lg:w-1/2
          "
        >
          <div className="mx-auto w-full max-w-[360px]">
            <div className="mb-8">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                {tr("Chào mừng trở lại", "Welcome back")}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {tr(
                  "Đăng nhập để tiếp tục làm việc với ICAMS",
                  "Sign in to continue working with ICAMS"
                )}
              </p>
            </div>

            {/* Form */}
            <LoginForm />
          </div>
        </div>
      </div>
    </div>
  );
}